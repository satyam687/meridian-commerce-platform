"""Meridian Commerce Platform — Python 3 HTTP API Server & Static Host.

Run:
    python backend/server.py
Default:
    http://localhost:8000
"""

from __future__ import annotations

import json
import mimetypes
import os
import sys
import time
import uuid
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.services import MetricsService, PricingService, RecommendationService, SearchService
from backend.storage import DynamoKVStore, RedshiftWarehouse, RelationalStore, S3ObjectStore, utc_now_iso

DATA_DIR = ROOT_DIR / "data"
FRONTEND_DIR = ROOT_DIR / "frontend"
BLUEPRINT_PATH = ROOT_DIR / "stack-blueprint.json"

relational = RelationalStore(
    db_path=DATA_DIR / "meridian.sqlite3",
    schema_path=DATA_DIR / "schema.sql",
    seed_path=DATA_DIR / "seed_products.json",
)
dynamo = DynamoKVStore(kv_path=DATA_DIR / "dynamodb_kv.json")
s3 = S3ObjectStore(bucket_root=DATA_DIR / "s3_bucket")
redshift = RedshiftWarehouse(log_path=DATA_DIR / "redshift_events.jsonl")

pricing_svc = PricingService()
search_svc = SearchService()
rec_svc = RecommendationService()
metrics_svc = MetricsService()

# Small in-memory edge cache mirroring CloudFront/Akamai micro-caching for GET reads
_RESPONSE_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
_CACHE_TTL_SEC = 10.0

mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")


def build_cart_response(session_id: str) -> dict[str, Any]:
    session = dynamo.get_session(session_id)
    raw_cart = dynamo.get_cart(session_id)
    member_tier = session.get("member_tier", "standard")
    ab_variant = session.get("ab_variant", "A")
    items: list[dict[str, Any]] = []
    subtotal = 0.0
    savings = 0.0

    for product_id, qty in raw_cart.items():
        product = relational.get_product(product_id)
        if not product:
            continue
        price_info = pricing_svc.compute_price(product, member_tier=member_tier, ab_variant=ab_variant)
        unit_price = price_info["final_price"]
        line_total = round(unit_price * qty, 2)
        subtotal += line_total
        savings += round(max(0.0, product["base_price"] - unit_price) * qty, 2)
        items.append(
            {
                "product_id": product["id"],
                "name": product["name"],
                "category": product["category"],
                "image_path": product["image_path"],
                "sku": product["sku"],
                "stock_qty": product["stock_qty"],
                "base_price": product["base_price"],
                "unit_price": unit_price,
                "quantity": qty,
                "line_total": line_total,
                "pricing_signal": price_info["signal"],
            }
        )

    shipping_fee = 0 if subtotal == 0 or subtotal >= 499 or member_tier == "prime" else 49
    coupon_discount = 0
    coupon_code = session.get("coupon_code")
    coupon_value = int(session.get("coupon_value", 0) or 0)
    if subtotal > 0 and coupon_value > 0:
        coupon_discount = min(coupon_value, max(0, int(subtotal) - 1))
    total = round(max(0, subtotal - coupon_discount + shipping_fee))
    return {
        "session_id": session_id,
        "member_tier": member_tier,
        "ab_variant": ab_variant,
        "location": session.get("location", "Jabalpur 482001"),
        "coupon_code": coupon_code,
        "coupon_discount": coupon_discount,
        "item_count": sum(i["quantity"] for i in items),
        "items": items,
        "subtotal": round(subtotal),
        "savings": round(savings + coupon_discount),
        "shipping_fee": shipping_fee,
        "total": total,
    }


def load_blueprint() -> dict[str, Any]:
    return json.loads(BLUEPRINT_PATH.read_text(encoding="utf-8"))


class MeridianHandler(BaseHTTPRequestHandler):
    server_version = "MeridianAPI/1.0"

    def log_message(self, format: str, *args: Any) -> None:
        # Concise structured stdout log
        sys.stdout.write(f"[meridian] {self.command} {self.path} -> {args[1] if len(args) > 1 else ''}\n")

    def _session_id(self, query: dict[str, list[str]]) -> str:
        hdr = self.headers.get("X-Session-Id")
        if hdr:
            return hdr[:64]
        return (query.get("session_id", ["demo-session"])[0] or "demo-session")[:64]

    def _auth_token(self) -> str | None:
        auth = self.headers.get("Authorization", "")
        if auth.lower().startswith("bearer "):
            return auth[7:].strip() or None
        return None

    def _current_user(self) -> dict[str, Any] | None:
        uid = dynamo.get_user_id_by_token(self._auth_token())
        return relational.get_user_by_id(uid) if uid else None

    def _set_common_headers(self, request_id: str, elapsed_ms: float, cache_status: str = "BYPASS") -> None:
        self.send_header("X-Request-Id", request_id)
        self.send_header("X-Service-Runtime", "python-3.13")
        self.send_header("X-Edge-Cache", cache_status)
        self.send_header("X-Origin-Latency-Ms", f"{elapsed_ms:.2f}")
        self.send_header("Alt-Svc", 'h3=":443"; ma=86400')
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Session-Id, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")

    def _send_json(
        self,
        payload: Any,
        status: int = 200,
        request_id: str = "",
        started: float = 0.0,
        cache_status: str = "MISS",
    ) -> None:
        body = json.dumps(payload).encode("utf-8")
        elapsed_ms = (time.perf_counter() - started) * 1000 if started else 0.0
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self._set_common_headers(request_id or uuid.uuid4().hex[:10], elapsed_ms, cache_status)
        self.end_headers()
        self.wfile.write(body)
        metrics_svc.record(urlparse(self.path).path, status, elapsed_ms, cache_hit=(cache_status == "HIT"))

    def _read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self._set_common_headers(uuid.uuid4().hex[:10], 0.0, "PREFLIGHT")
        self.end_headers()

    def do_GET(self) -> None:
        started = time.perf_counter()
        req_id = uuid.uuid4().hex[:10]
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)
        session_id = self._session_id(query)

        if path.startswith("/api/"):
            return self._handle_api_get(path, query, session_id, req_id, started)
        return self._serve_static(path, req_id, started)

    def do_POST(self) -> None:
        started = time.perf_counter()
        req_id = uuid.uuid4().hex[:10]
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)
        session_id = self._session_id(query)
        try:
            body = self._read_json_body()
        except json.JSONDecodeError:
            return self._send_json({"error": "Invalid JSON body"}, 400, req_id, started)
        return self._handle_api_post(path, body, session_id, req_id, started)

    def do_PATCH(self) -> None:
        started = time.perf_counter()
        req_id = uuid.uuid4().hex[:10]
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            body = self._read_json_body()
        except json.JSONDecodeError:
            return self._send_json({"error": "Invalid JSON body"}, 400, req_id, started)
        if path.startswith("/api/admin/products/"):
            pid = path.split("/api/admin/products/", 1)[1].strip("/")
            updated = relational.update_product(pid, body)
            if not updated:
                return self._send_json({"error": "Product not found"}, 404, req_id, started)
            _RESPONSE_CACHE.clear()
            return self._send_json(updated, 200, req_id, started)
        return self._send_json({"error": "Not found"}, 404, req_id, started)

    def do_DELETE(self) -> None:
        started = time.perf_counter()
        req_id = uuid.uuid4().hex[:10]
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)
        session_id = self._session_id(query)

        if path.startswith("/api/cart/"):
            product_id = path.split("/api/cart/", 1)[1].strip("/")
            dynamo.set_cart_item(session_id, product_id, 0)
            _RESPONSE_CACHE.clear()
            return self._send_json(build_cart_response(session_id), 200, req_id, started)
        if path.startswith("/api/admin/products/"):
            pid = path.split("/api/admin/products/", 1)[1].strip("/")
            ok = relational.delete_product(pid)
            _RESPONSE_CACHE.clear()
            if not ok:
                return self._send_json({"error": "Product not found"}, 404, req_id, started)
            return self._send_json({"deleted": pid}, 200, req_id, started)
        return self._send_json({"error": "Not found"}, 404, req_id, started)

    def _handle_api_get(
        self, path: str, query: dict[str, list[str]], session_id: str, req_id: str, started: float
    ) -> None:
        session = dynamo.get_session(session_id)
        member_tier = session.get("member_tier", "standard")
        ab_variant = session.get("ab_variant", "A")

        if path == "/api/health":
            return self._send_json(
                {
                    "status": "ok",
                    "service": "meridian-backend",
                    "runtime": "python-3.13",
                    "timestamp": utc_now_iso(),
                    "protocol_hint": "HTTP/3 Alt-Svc enabled",
                },
                200,
                req_id,
                started,
                "BYPASS",
            )

        if path == "/api/products":
            category = query.get("category", [None])[0]
            cache_key = f"products:{category}:{member_tier}:{ab_variant}"
            cached = _RESPONSE_CACHE.get(cache_key)
            if cached and time.time() - cached[0] < _CACHE_TTL_SEC:
                return self._send_json(cached[1], 200, req_id, started, "HIT")

            products = relational.list_products(category=category)
            for p in products:
                p["pricing"] = pricing_svc.compute_price(p, member_tier=member_tier, ab_variant=ab_variant)
            payload = {
                "categories": relational.list_categories(),
                "total": len(products),
                "ab_variant": ab_variant,
                "member_tier": member_tier,
                "products": products,
            }
            _RESPONSE_CACHE[cache_key] = (time.time(), payload)
            return self._send_json(payload, 200, req_id, started, "MISS")

        if path.startswith("/api/products/") and path.endswith("/reviews"):
            pid = path.split("/api/products/", 1)[1].rsplit("/reviews", 1)[0].strip("/")
            return self._send_json(relational.list_reviews(pid), 200, req_id, started, "BYPASS")

        if path.startswith("/api/products/"):
            product_id = path.split("/api/products/", 1)[1].strip("/")
            product = relational.get_product(product_id)
            if not product:
                return self._send_json({"error": "Product not found"}, 404, req_id, started)
            product["pricing"] = pricing_svc.compute_price(product, member_tier=member_tier, ab_variant=ab_variant)
            dynamo.record_view(session_id, product["id"], product["category"])
            redshift.ingest_event(
                "product_view", session_id, ab_variant, {"product_id": product["id"], "category": product["category"]}
            )
            return self._send_json(product, 200, req_id, started, "MISS")

        if path == "/api/recent-views":
            ids = session.get("recent_views", [])
            items = []
            for pid in ids:
                prod = relational.get_product(pid)
                if prod:
                    prod["pricing"] = pricing_svc.compute_price(prod, member_tier=member_tier, ab_variant=ab_variant)
                    items.append(prod)
            return self._send_json({"items": items}, 200, req_id, started, "BYPASS")

        if path == "/api/auth/me":
            user = self._current_user()
            return self._send_json({"authenticated": bool(user), "user": user}, 200, req_id, started, "BYPASS")

        if path.startswith("/api/receipts/"):
            fname = path.split("/api/receipts/", 1)[1].strip("/")
            data = s3.get_json(f"receipts/{fname}")
            if data is None:
                return self._send_json({"error": "Receipt not found"}, 404, req_id, started)
            return self._send_json(data, 200, req_id, started, "HIT")

        if path == "/api/search":
            q = query.get("q", [""])[0]
            category = query.get("category", [None])[0]
            sort = query.get("sort", ["relevance"])[0]
            max_price_raw = query.get("max_price", [None])[0]
            min_price_raw = query.get("min_price", [None])[0]
            min_rating_raw = query.get("min_rating", [None])[0]
            in_stock = query.get("in_stock", ["0"])[0] in ("1", "true", "yes")
            max_price = float(max_price_raw) if max_price_raw else None
            min_price = float(min_price_raw) if min_price_raw else None
            min_rating = float(min_rating_raw) if min_rating_raw else None
            all_products = relational.list_products()
            result = search_svc.search(
                all_products,
                query=q,
                category=category,
                sort=sort,
                pricing_service=pricing_svc,
                member_tier=member_tier,
                ab_variant=ab_variant,
                max_price=max_price,
                min_price=min_price,
                min_rating=min_rating,
                in_stock=in_stock,
            )
            if q.strip():
                redshift.ingest_event(
                    "search", session_id, ab_variant, {"query": q.strip(), "results": result["total"]}
                )
            return self._send_json(result, 200, req_id, started, "MISS")

        if path == "/api/recommendations":
            context_id = query.get("product_id", [None])[0]
            limit = int(query.get("limit", ["4"])[0] or 4)
            cart_ids = set(dynamo.get_cart(session_id).keys())
            all_products = relational.list_products()
            recs = rec_svc.recommend(
                all_products,
                session=session,
                cart_ids=cart_ids,
                pricing_service=pricing_svc,
                limit=max(1, min(limit, 8)),
                context_product_id=context_id,
            )
            return self._send_json(recs, 200, req_id, started, "MISS")

        if path == "/api/pricing":
            product_id = query.get("product_id", [None])[0]
            if not product_id:
                return self._send_json({"error": "product_id required"}, 400, req_id, started)
            product = relational.get_product(product_id)
            if not product:
                return self._send_json({"error": "Product not found"}, 404, req_id, started)
            return self._send_json(
                pricing_svc.compute_price(product, member_tier=member_tier, ab_variant=ab_variant),
                200,
                req_id,
                started,
                "BYPASS",
            )

        if path == "/api/cart":
            return self._send_json(build_cart_response(session_id), 200, req_id, started, "BYPASS")

        if path == "/api/wishlist":
            return self._send_json({"session_id": session_id, "product_ids": dynamo.get_wishlist(session_id)}, 200, req_id, started, "BYPASS")

        if path == "/api/orders":
            user = self._current_user()
            return self._send_json(
                {"orders": relational.list_orders(session_id=session_id, user_id=user["id"] if user else None)},
                200,
                req_id,
                started,
                "BYPASS",
            )

        if path == "/api/admin/overview":
            products = relational.list_products()
            orders = relational.list_orders()
            low_stock = [p for p in products if p["stock_qty"] <= 15]
            return self._send_json(
                {
                    "total_skus": len(products),
                    "total_stock_units": sum(p["stock_qty"] for p in products),
                    "low_stock_count": len(low_stock),
                    "low_stock_products": low_stock,
                    "total_orders": len(orders),
                    "gross_revenue": round(sum(o["total_amount"] for o in orders)),
                    "products": products,
                    "recent_orders": orders[:12],
                },
                200,
                req_id,
                started,
                "BYPASS",
            )

        if path == "/api/ab-test":
            experiments = dynamo.get_experiments()
            return self._send_json(
                {
                    "session_id": session_id,
                    "active_variant": ab_variant,
                    "member_tier": member_tier,
                    "experiments": experiments,
                },
                200,
                req_id,
                started,
                "BYPASS",
            )

        if path == "/api/architecture":
            return self._send_json(
                {
                    "blueprint": load_blueprint(),
                    "runtime": {
                        "backend": "Python 3.13 ThreadingHTTPServer",
                        "gateway_available": True,
                        "edge_cache_entries": len(_RESPONSE_CACHE),
                    },
                    "metrics": metrics_svc.snapshot(),
                    "storage": {
                        "relational": relational.stats(),
                        "dynamodb": dynamo.stats(),
                        "s3": s3.stats(),
                        "redshift": redshift.stats(),
                    },
                },
                200,
                req_id,
                started,
                "BYPASS",
            )

        if path == "/api/analytics":
            data = redshift.query_analytics()
            data["metrics"] = metrics_svc.snapshot()
            data["storage"] = {
                "relational": relational.stats(),
                "dynamodb": dynamo.stats(),
                "s3": s3.stats(),
                "redshift": redshift.stats(),
            }
            return self._send_json(data, 200, req_id, started, "BYPASS")

        if path == "/api/metrics":
            return self._send_json(metrics_svc.snapshot(), 200, req_id, started, "BYPASS")

        if path == "/api/storage/inspector":
            return self._send_json(
                {
                    "relational": relational.stats(),
                    "dynamodb": dynamo.stats(),
                    "s3": {**s3.stats(), "objects": s3.list_objects(limit=24)},
                    "redshift": redshift.stats(),
                },
                200,
                req_id,
                started,
                "BYPASS",
            )

        return self._send_json({"error": f"Unknown API endpoint: {path}"}, 404, req_id, started)

    def _handle_api_post(
        self, path: str, body: dict[str, Any], session_id: str, req_id: str, started: float
    ) -> None:
        session = dynamo.get_session(session_id)
        ab_variant = session.get("ab_variant", "A")

        if path == "/api/cart":
            product_id = str(body.get("product_id", "")).strip()
            mode = body.get("mode", "add")
            qty = int(body.get("quantity", 1))
            product = relational.get_product(product_id)
            if not product:
                return self._send_json({"error": "Product not found"}, 404, req_id, started)

            current = dynamo.get_cart(session_id).get(product_id, 0)
            new_qty = qty if mode == "set" else current + qty
            dynamo.set_cart_item(session_id, product_id, max(0, new_qty))
            if new_qty > current:
                price_info = pricing_svc.compute_price(
                    product, member_tier=session.get("member_tier", "standard"), ab_variant=ab_variant
                )
                redshift.ingest_event(
                    "add_to_cart",
                    session_id,
                    ab_variant,
                    {"product_id": product_id, "price": price_info["final_price"]},
                )
            return self._send_json(build_cart_response(session_id), 200, req_id, started)

        if path == "/api/wishlist/toggle":
            product_id = str(body.get("product_id", "")).strip()
            if not relational.get_product(product_id):
                return self._send_json({"error": "Product not found"}, 404, req_id, started)
            wl = dynamo.toggle_wishlist(session_id, product_id)
            return self._send_json({"session_id": session_id, "product_ids": wl}, 200, req_id, started)

        if path == "/api/orders":
            cart = build_cart_response(session_id)
            if not cart["items"]:
                return self._send_json({"error": "Cart is empty"}, 400, req_id, started)
            user = self._current_user()
            customer_name = str(body.get("customer_name") or (user["full_name"] if user else "Satya Verma")).strip() or "Satya Verma"
            customer_email = str(body.get("customer_email") or (user["email"] if user else "satya@meridian.in")).strip() or "satya@meridian.in"
            shipping_city = str(body.get("shipping_city", cart.get("location", "Jabalpur 482001"))).strip() or "Jabalpur 482001"
            payment_method = str(body.get("payment_method", "UPI")).strip().upper()[:32] or "UPI"

            receipt_key = f"receipts/receipt-{uuid.uuid4().hex[:8]}.json"
            s3_uri = s3.put_json(
                receipt_key,
                {
                    "generated_at": utc_now_iso(),
                    "customer_name": customer_name,
                    "customer_email": customer_email,
                    "shipping_city": shipping_city,
                    "payment_method": payment_method,
                    "coupon_code": cart.get("coupon_code"),
                    "ab_variant": ab_variant,
                    "gst_rate": "18% (included)",
                    "items": cart["items"],
                    "totals": {
                        "subtotal": cart["subtotal"],
                        "savings": cart["savings"],
                        "shipping_fee": cart["shipping_fee"],
                        "total": cart["total"],
                    },
                },
            )
            order = relational.create_order(
                session_id=session_id,
                customer_name=customer_name,
                customer_email=customer_email,
                shipping_city=shipping_city,
                ab_variant=ab_variant,
                items=cart["items"],
                subtotal=cart["subtotal"],
                discount_amount=cart["savings"],
                shipping_fee=cart["shipping_fee"],
                total_amount=cart["total"],
                s3_receipt_key=s3_uri,
                payment_method=payment_method,
                user_id=user["id"] if user else None,
                coupon_code=cart.get("coupon_code"),
            )
            dynamo.clear_cart(session_id)
            _RESPONSE_CACHE.clear()
            redshift.ingest_event(
                "purchase", session_id, ab_variant, {"order_id": order["id"], "total": order["total_amount"], "payment": payment_method}
            )
            return self._send_json(order, 201, req_id, started)

        if path.startswith("/api/orders/") and path.endswith("/advance"):
            oid = path.split("/api/orders/", 1)[1].rsplit("/advance", 1)[0].strip("/")
            updated = relational.advance_order_status(oid)
            if not updated:
                return self._send_json({"error": "Order not found"}, 404, req_id, started)
            return self._send_json(updated, 200, req_id, started)

        if path == "/api/auth/register":
            full_name = str(body.get("full_name", "")).strip()
            email = str(body.get("email", "")).strip().lower()
            password = str(body.get("password", ""))
            if len(full_name) < 2 or "@" not in email or len(password) < 4:
                return self._send_json({"error": "Enter name, valid email, and password (4+ chars)."}, 400, req_id, started)
            try:
                user = relational.create_user(full_name, email, password, member_tier=session.get("member_tier", "standard"))
            except Exception:
                return self._send_json({"error": "An account with that email already exists."}, 409, req_id, started)
            token = uuid.uuid4().hex + uuid.uuid4().hex
            dynamo.set_auth_token(token, user["id"])
            return self._send_json({"token": token, "user": user}, 201, req_id, started)

        if path == "/api/auth/login":
            email = str(body.get("email", "")).strip().lower()
            password = str(body.get("password", ""))
            user = relational.authenticate_user(email, password)
            if not user:
                return self._send_json({"error": "Invalid email or password."}, 401, req_id, started)
            token = uuid.uuid4().hex + uuid.uuid4().hex
            dynamo.set_auth_token(token, user["id"])
            dynamo.update_session(session_id, member_tier=user["member_tier"])
            _RESPONSE_CACHE.clear()
            return self._send_json({"token": token, "user": user}, 200, req_id, started)

        if path == "/api/auth/logout":
            dynamo.delete_auth_token(self._auth_token())
            return self._send_json({"ok": True}, 200, req_id, started)

        if path.startswith("/api/products/") and path.endswith("/reviews"):
            pid = path.split("/api/products/", 1)[1].rsplit("/reviews", 1)[0].strip("/")
            user = self._current_user()
            author = str(body.get("author_name") or (user["full_name"] if user else "Verified Shopper")).strip()
            rating = int(body.get("rating", 5) or 5)
            title = str(body.get("title", "")).strip() or "Great product"
            comment = str(body.get("comment", "")).strip()
            if not comment:
                return self._send_json({"error": "Review comment is required."}, 400, req_id, started)
            review = relational.add_review(pid, author, rating, title, comment, verified=bool(user))
            if not review:
                return self._send_json({"error": "Product not found"}, 404, req_id, started)
            _RESPONSE_CACHE.clear()
            return self._send_json(review, 201, req_id, started)

        if path == "/api/admin/products":
            name = str(body.get("name", "")).strip()
            if not name:
                return self._send_json({"error": "Product name is required."}, 400, req_id, started)
            created = relational.create_product(body)
            _RESPONSE_CACHE.clear()
            return self._send_json(created, 201, req_id, started)

        if path == "/api/ab-test":
            updates: dict[str, Any] = {}
            if body.get("variant") in ("A", "B"):
                updates["ab_variant"] = body["variant"]
            if body.get("member_tier") in ("standard", "prime"):
                updates["member_tier"] = body["member_tier"]
            updated = dynamo.update_session(session_id, **updates)
            _RESPONSE_CACHE.clear()
            redshift.ingest_event(
                "experiment_assignment",
                session_id,
                updated["ab_variant"],
                {"member_tier": updated["member_tier"]},
            )
            return self._send_json(
                {
                    "session_id": session_id,
                    "active_variant": updated["ab_variant"],
                    "member_tier": updated["member_tier"],
                    "experiments": dynamo.get_experiments(),
                },
                200,
                req_id,
                started,
            )

        if path == "/api/events":
            event_type = str(body.get("type", "page_view")).strip()
            payload = body.get("payload", {})
            if not isinstance(payload, dict):
                payload = {}
            record = redshift.ingest_event(event_type, session_id, ab_variant, payload)
            return self._send_json(record, 201, req_id, started)

        if path == "/api/location":
            location = str(body.get("location", "Jabalpur 482001")).strip()[:64] or "Jabalpur 482001"
            updated = dynamo.update_session(session_id, location=location)
            return self._send_json({"session_id": session_id, "location": updated["location"]}, 200, req_id, started)

        if path == "/api/coupon":
            code = str(body.get("code", "")).strip().upper()[:32]
            preset_coupons = {"WELCOME100": 100, "FEST200": 200, "MEGA300": 300, "SAVE50": 50, "SPIN50": 50, "SPIN100": 100, "SPIN150": 150, "SPIN300": 300, "LOOT75": 75}
            raw_val = int(body.get("value", 0) or 0)
            value = raw_val if raw_val > 0 else preset_coupons.get(code, 0)
            if code and value <= 0:
                return self._send_json({"error": f"Invalid coupon code '{code}'. Try WELCOME100, FEST200, or spin the wheel!"}, 400, req_id, started)
            value = max(0, min(value, 300))
            dynamo.update_session(session_id, coupon_code=code or None, coupon_value=value)
            if code:
                redshift.ingest_event("coupon_won", session_id, ab_variant, {"code": code, "value": value})
            return self._send_json(build_cart_response(session_id), 200, req_id, started)

        return self._send_json({"error": f"Unknown POST endpoint: {path}"}, 404, req_id, started)

    def _serve_static(self, path: str, req_id: str, started: float) -> None:
        rel = "index.html" if path in ("/", "") else path.lstrip("/")
        candidate = (FRONTEND_DIR / rel).resolve()
        # Prevent path traversal outside frontend/
        if not str(candidate).startswith(str(FRONTEND_DIR.resolve())) or not candidate.is_file():
            candidate = FRONTEND_DIR / "index.html"

        data = candidate.read_bytes()
        mime, _ = mimetypes.guess_type(str(candidate))
        mime = mime or "application/octet-stream"
        elapsed_ms = (time.perf_counter() - started) * 1000
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "public, max-age=300" if candidate.suffix in (".svg", ".css", ".js") else "no-cache")
        self._set_common_headers(req_id, elapsed_ms, "HIT" if candidate.suffix in (".svg", ".css", ".js") else "MISS")
        self.end_headers()
        self.wfile.write(data)
        metrics_svc.record(path, 200, elapsed_ms, cache_hit=(candidate.suffix == ".svg"))


def main() -> None:
    port = int(os.environ.get("PORT") or os.environ.get("MERIDIAN_PORT") or "8000")
    host = os.environ.get("MERIDIAN_HOST", "127.0.0.1")
    server = ThreadingHTTPServer((host, port), MeridianHandler)
    print(f"Meridian Commerce Platform running at http://{host}:{port}")
    print(f"  Frontend : {FRONTEND_DIR}")
    print(f"  SQLite DB: {DATA_DIR / 'meridian.sqlite3'}")
    print(f"  KV Store : {DATA_DIR / 'dynamodb_kv.json'}")
    print(f"  S3 Bucket: {DATA_DIR / 's3_bucket'}")
    print(f"  Warehouse: {DATA_DIR / 'redshift_events.jsonl'}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Meridian server...")
        server.server_close()


if __name__ == "__main__":
    main()
