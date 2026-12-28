"""Multi-store persistence layer mirroring enterprise commerce storage:
- RelationalStore (SQLite executing MySQL-compatible DDL) -> Amazon RDS MySQL
- DynamoKVStore (thread-safe JSON key-value store)          -> Amazon DynamoDB
- S3ObjectStore (local bucket directory)                     -> Amazon S3
- RedshiftWarehouse (append-only JSONL event log + SQL agg)  -> Kinesis + Amazon Redshift
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import re
import sqlite3
import threading
import uuid
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    actual_salt = salt or os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), actual_salt.encode("utf-8"), 120_000)
    return dk.hex(), actual_salt


def verify_password(password: str, expected_hash: str, salt: str) -> bool:
    computed, _ = hash_password(password, salt)
    return hmac.compare_digest(computed, expected_hash)


ORDER_PIPELINE = [
    ("CONFIRMED", "Order confirmed & payment verified"),
    ("PACKED", "Packed securely at Meridian Fulfillment Center"),
    ("SHIPPED", "Handed over to Meridian Express courier"),
    ("OUT_FOR_DELIVERY", "Out for delivery in your city"),
    ("DELIVERED", "Delivered successfully to customer"),
]


class RelationalStore:
    """MySQL-compatible relational store powered locally by SQLite3."""

    def __init__(self, db_path: Path, schema_path: Path, seed_path: Path) -> None:
        self.db_path = db_path
        self.schema_path = schema_path
        self.seed_path = seed_path
        self._lock = threading.RLock()
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema_and_seed()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema_and_seed(self) -> None:
        with self._lock, self._connect() as conn:
            schema_sql = self.schema_path.read_text(encoding="utf-8")
            conn.executescript(schema_sql)
            # Non-destructive column migrations for upgraded databases
            existing_order_cols = {
                r["name"] for r in conn.execute("PRAGMA table_info(orders)").fetchall()
            }
            if "payment_method" not in existing_order_cols:
                conn.execute("ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'UPI'")
            if "user_id" not in existing_order_cols:
                conn.execute("ALTER TABLE orders ADD COLUMN user_id TEXT")
            if "coupon_code" not in existing_order_cols:
                conn.execute("ALTER TABLE orders ADD COLUMN coupon_code TEXT")

            count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
            if count == 0 and self.seed_path.exists():
                products = json.loads(self.seed_path.read_text(encoding="utf-8"))
                now = utc_now_iso()
                for item in products:
                    conn.execute(
                        """
                        INSERT INTO products (
                            id, slug, name, category, base_price, compare_at_price,
                            rating, review_count, stock_qty, sku, badge, image_path,
                            summary, specs_json, tags_json, demand_index, featured, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            item["id"],
                            item["slug"],
                            item["name"],
                            item["category"],
                            float(item["base_price"]),
                            float(item["compare_at_price"]) if item.get("compare_at_price") is not None else None,
                            float(item.get("rating", 4.5)),
                            int(item.get("review_count", 0)),
                            int(item.get("stock_qty", 0)),
                            item["sku"],
                            item.get("badge"),
                            item["image_path"],
                            item["summary"],
                            json.dumps(item.get("specs", {})),
                            json.dumps(item.get("tags", [])),
                            float(item.get("demand_index", 1.0)),
                            1 if item.get("featured") else 0,
                            now,
                        ),
                    )
            # Seed starter verified reviews if empty
            rev_count = conn.execute("SELECT COUNT(*) FROM reviews").fetchone()[0]
            if rev_count == 0:
                now = utc_now_iso()
                seed_reviews = [
                    ("p-mob-01", "Rohan Sharma", 5, "Two full days on one charge", "7000mAh battery easily lasts 2 days of heavy 5G use. Display is bright outdoors.", 1, 42),
                    ("p-mob-01", "Priya Nair", 4, "Best value battery phone", "Camera performs well in daylight and fast charging is handy. Slight heft from the big battery.", 1, 18),
                    ("p-toy-02", "Ananya Gupta", 5, "Super soft & adorable", "Gifted this panda plush to my niece — stitching quality is great for the price!", 1, 31),
                    ("p-trm-03", "Vikram Patel", 5, "Clean trim, zero nicks", "USB-C charge is convenient and IPX7 wash works smoothly. Great deal at ₹299.", 1, 64),
                    ("p-trm-03", "Amit Verma", 4, "Solid everyday groomer", "Battery holds up well over weeks. Blade stays sharp.", 1, 14),
                    ("p-anc-07", "Neha Kulkarni", 5, "Quiet studio sound", "Blocks office hum impressively well and feels super comfortable on long calls.", 1, 29),
                    ("p-ear-05", "Karan Joshi", 5, "Loud bass & clear calls", "ENC mic actually cancels traffic noise nicely during metro commutes.", 1, 23),
                    ("p-cas-04", "Divya Menon", 5, "Strong magnetic snap", "Matte back resists fingerprints and raised camera lip protects lenses cleanly.", 1, 15),
                ]
                for pid, author, rating, title, comment, verified, helpful in seed_reviews:
                    exists = conn.execute("SELECT 1 FROM products WHERE id = ?", (pid,)).fetchone()
                    if exists:
                        conn.execute(
                            """
                            INSERT INTO reviews (id, product_id, author_name, rating, title, comment, verified_purchase, helpful_count, created_at)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                            """,
                            (f"rev-{uuid.uuid4().hex[:8]}", pid, author, rating, title, comment, verified, helpful, now),
                        )
            # Backfill initial status history for existing orders
            orders_without_hist = conn.execute(
                "SELECT id, status, created_at FROM orders WHERE id NOT IN (SELECT DISTINCT order_id FROM order_status_history)"
            ).fetchall()
            for row in orders_without_hist:
                conn.execute(
                    "INSERT INTO order_status_history (order_id, status, note, updated_at) VALUES (?, ?, ?, ?)",
                    (row["id"], row["status"], "Order confirmed & payment verified", row["created_at"]),
                )
            conn.commit()

    @staticmethod
    def _row_to_product(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "slug": row["slug"],
            "name": row["name"],
            "category": row["category"],
            "base_price": round(float(row["base_price"]), 2),
            "compare_at_price": round(float(row["compare_at_price"]), 2) if row["compare_at_price"] is not None else None,
            "rating": float(row["rating"]),
            "review_count": int(row["review_count"]),
            "stock_qty": int(row["stock_qty"]),
            "sku": row["sku"],
            "badge": row["badge"],
            "image_path": row["image_path"],
            "summary": row["summary"],
            "specs": json.loads(row["specs_json"]),
            "tags": json.loads(row["tags_json"]),
            "demand_index": float(row["demand_index"]),
            "featured": bool(row["featured"]),
            "created_at": row["created_at"],
        }

    def list_products(self, category: str | None = None) -> list[dict[str, Any]]:
        with self._lock, self._connect() as conn:
            if category and category.lower() != "all":
                rows = conn.execute(
                    "SELECT * FROM products WHERE LOWER(category) = LOWER(?) ORDER BY featured DESC, rating DESC",
                    (category,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM products ORDER BY featured DESC, rating DESC, review_count DESC"
                ).fetchall()
            return [self._row_to_product(r) for r in rows]

    def get_product(self, product_id: str) -> dict[str, Any] | None:
        with self._lock, self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM products WHERE id = ? OR slug = ?",
                (product_id, product_id),
            ).fetchone()
            return self._row_to_product(row) if row else None

    def list_categories(self) -> list[dict[str, Any]]:
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                "SELECT category, COUNT(*) AS count FROM products GROUP BY category ORDER BY count DESC, category ASC"
            ).fetchall()
            return [{"name": r["category"], "count": int(r["count"])} for r in rows]

    def create_order(
        self,
        session_id: str,
        customer_name: str,
        customer_email: str,
        shipping_city: str,
        ab_variant: str,
        items: list[dict[str, Any]],
        subtotal: float,
        discount_amount: float,
        shipping_fee: float,
        total_amount: float,
        s3_receipt_key: str,
        payment_method: str = "UPI",
        user_id: str | None = None,
        coupon_code: str | None = None,
    ) -> dict[str, Any]:
        order_id = f"ORD-{uuid.uuid4().hex[:8].upper()}"
        created_at = utc_now_iso()
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT INTO orders (
                    id, session_id, customer_name, customer_email, shipping_city,
                    ab_variant, subtotal, discount_amount, shipping_fee, total_amount,
                    status, s3_receipt_key, created_at, payment_method, user_id, coupon_code
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    order_id,
                    session_id,
                    customer_name,
                    customer_email,
                    shipping_city,
                    ab_variant,
                    round(subtotal, 2),
                    round(discount_amount, 2),
                    round(shipping_fee, 2),
                    round(total_amount, 2),
                    "CONFIRMED",
                    s3_receipt_key,
                    created_at,
                    payment_method,
                    user_id,
                    coupon_code,
                ),
            )
            conn.execute(
                "INSERT INTO order_status_history (order_id, status, note, updated_at) VALUES (?, ?, ?, ?)",
                (order_id, "CONFIRMED", f"Order confirmed · Payment via {payment_method}", created_at),
            )
            for item in items:
                conn.execute(
                    """
                    INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, line_total)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        order_id,
                        item["product_id"],
                        item["name"],
                        round(float(item["unit_price"]), 2),
                        int(item["quantity"]),
                        round(float(item["line_total"]), 2),
                    ),
                )
                conn.execute(
                    "UPDATE products SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?",
                    (int(item["quantity"]), item["product_id"]),
                )
            conn.commit()
        return {
            "id": order_id,
            "session_id": session_id,
            "user_id": user_id,
            "customer_name": customer_name,
            "customer_email": customer_email,
            "shipping_city": shipping_city,
            "payment_method": payment_method,
            "coupon_code": coupon_code,
            "ab_variant": ab_variant,
            "subtotal": round(subtotal, 2),
            "discount_amount": round(discount_amount, 2),
            "shipping_fee": round(shipping_fee, 2),
            "total_amount": round(total_amount, 2),
            "status": "CONFIRMED",
            "s3_receipt_key": s3_receipt_key,
            "created_at": created_at,
            "items": items,
            "history": [{"status": "CONFIRMED", "note": f"Order confirmed · Payment via {payment_method}", "updated_at": created_at}],
        }

    def list_orders(self, session_id: str | None = None, user_id: str | None = None) -> list[dict[str, Any]]:
        with self._lock, self._connect() as conn:
            if user_id and session_id:
                orders = conn.execute(
                    "SELECT * FROM orders WHERE user_id = ? OR session_id = ? ORDER BY created_at DESC LIMIT 50",
                    (user_id, session_id),
                ).fetchall()
            elif session_id:
                orders = conn.execute(
                    "SELECT * FROM orders WHERE session_id = ? ORDER BY created_at DESC LIMIT 50",
                    (session_id,),
                ).fetchall()
            else:
                orders = conn.execute("SELECT * FROM orders ORDER BY created_at DESC LIMIT 50").fetchall()
            result: list[dict[str, Any]] = []
            for o in orders:
                items = conn.execute(
                    "SELECT product_id, product_name, unit_price, quantity, line_total FROM order_items WHERE order_id = ?",
                    (o["id"],),
                ).fetchall()
                hist = conn.execute(
                    "SELECT status, note, updated_at FROM order_status_history WHERE order_id = ? ORDER BY id ASC",
                    (o["id"],),
                ).fetchall()
                keys = set(o.keys())
                result.append(
                    {
                        "id": o["id"],
                        "session_id": o["session_id"],
                        "user_id": o["user_id"] if "user_id" in keys else None,
                        "customer_name": o["customer_name"],
                        "customer_email": o["customer_email"],
                        "shipping_city": o["shipping_city"],
                        "payment_method": o["payment_method"] if "payment_method" in keys else "UPI",
                        "coupon_code": o["coupon_code"] if "coupon_code" in keys else None,
                        "ab_variant": o["ab_variant"],
                        "subtotal": float(o["subtotal"]),
                        "discount_amount": float(o["discount_amount"]),
                        "shipping_fee": float(o["shipping_fee"]),
                        "total_amount": float(o["total_amount"]),
                        "status": o["status"],
                        "s3_receipt_key": o["s3_receipt_key"],
                        "created_at": o["created_at"],
                        "items": [dict(i) for i in items],
                        "history": [dict(h) for h in hist],
                    }
                )
            return result

    def advance_order_status(self, order_id: str) -> dict[str, Any] | None:
        with self._lock, self._connect() as conn:
            row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
            if not row:
                return None
            current = row["status"]
            stages = [s[0] for s in ORDER_PIPELINE]
            try:
                idx = stages.index(current)
            except ValueError:
                idx = 0
            next_idx = min(idx + 1, len(ORDER_PIPELINE) - 1)
            next_status, note = ORDER_PIPELINE[next_idx]
            if next_status != current:
                now = utc_now_iso()
                conn.execute("UPDATE orders SET status = ? WHERE id = ?", (next_status, order_id))
                conn.execute(
                    "INSERT INTO order_status_history (order_id, status, note, updated_at) VALUES (?, ?, ?, ?)",
                    (order_id, next_status, note, now),
                )
                conn.commit()
        orders = self.list_orders()
        return next((o for o in orders if o["id"] == order_id), None)

    # --- Users / Auth ---
    def create_user(self, full_name: str, email: str, password: str, member_tier: str = "standard") -> dict[str, Any]:
        clean_email = email.strip().lower()
        pw_hash, pw_salt = hash_password(password)
        user_id = f"usr-{uuid.uuid4().hex[:8]}"
        created_at = utc_now_iso()
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT INTO users (id, full_name, email, password_hash, password_salt, role, member_tier, created_at)
                VALUES (?, ?, ?, ?, ?, 'customer', ?, ?)
                """,
                (user_id, full_name.strip(), clean_email, pw_hash, pw_salt, member_tier, created_at),
            )
            conn.commit()
        return {"id": user_id, "full_name": full_name.strip(), "email": clean_email, "role": "customer", "member_tier": member_tier, "created_at": created_at}

    def authenticate_user(self, email: str, password: str) -> dict[str, Any] | None:
        clean_email = email.strip().lower()
        with self._lock, self._connect() as conn:
            row = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()
            if not row:
                return None
            if not verify_password(password, row["password_hash"], row["password_salt"]):
                return None
            return {
                "id": row["id"],
                "full_name": row["full_name"],
                "email": row["email"],
                "role": row["role"],
                "member_tier": row["member_tier"],
                "created_at": row["created_at"],
            }

    def get_user_by_id(self, user_id: str) -> dict[str, Any] | None:
        with self._lock, self._connect() as conn:
            row = conn.execute("SELECT id, full_name, email, role, member_tier, created_at FROM users WHERE id = ?", (user_id,)).fetchone()
            return dict(row) if row else None

    def update_user_tier(self, user_id: str, member_tier: str) -> None:
        with self._lock, self._connect() as conn:
            conn.execute("UPDATE users SET member_tier = ? WHERE id = ?", (member_tier, user_id))
            conn.commit()

    # --- Reviews & Ratings ---
    def list_reviews(self, product_id: str) -> dict[str, Any]:
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                "SELECT id, product_id, author_name, rating, title, comment, verified_purchase, helpful_count, created_at FROM reviews WHERE product_id = ? ORDER BY created_at DESC, helpful_count DESC",
                (product_id,),
            ).fetchall()
            items = [dict(r) for r in rows]
            dist = {str(s): 0 for s in range(1, 6)}
            for r in items:
                dist[str(int(r["rating"]))] += 1
            return {"product_id": product_id, "total": len(items), "distribution": dist, "reviews": items}

    def add_review(self, product_id: str, author_name: str, rating: int, title: str, comment: str, verified: bool = False) -> dict[str, Any] | None:
        rating = max(1, min(5, int(rating)))
        now = utc_now_iso()
        rid = f"rev-{uuid.uuid4().hex[:8]}"
        with self._lock, self._connect() as conn:
            prod = conn.execute("SELECT rating, review_count FROM products WHERE id = ?", (product_id,)).fetchone()
            if not prod:
                return None
            conn.execute(
                """
                INSERT INTO reviews (id, product_id, author_name, rating, title, comment, verified_purchase, helpful_count, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
                """,
                (rid, product_id, author_name.strip()[:60], rating, title.strip()[:120], comment.strip()[:800], 1 if verified else 0, now),
            )
            old_avg = float(prod["rating"])
            old_cnt = int(prod["review_count"])
            new_cnt = old_cnt + 1
            new_avg = round(((old_avg * old_cnt) + rating) / new_cnt, 2)
            conn.execute("UPDATE products SET rating = ?, review_count = ? WHERE id = ?", (new_avg, new_cnt, product_id))
            conn.commit()
        return {"id": rid, "product_id": product_id, "author_name": author_name, "rating": rating, "title": title, "comment": comment, "verified_purchase": verified, "helpful_count": 0, "created_at": now, "updated_rating": new_avg, "updated_review_count": new_cnt}

    # --- Admin Inventory CRUD ---
    def create_product(self, data: dict[str, Any]) -> dict[str, Any]:
        pid = f"p-adm-{uuid.uuid4().hex[:6]}"
        name = str(data.get("name", "New Product")).strip()
        slug_base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or pid
        slug = f"{slug_base}-{uuid.uuid4().hex[:4]}"
        sku = str(data.get("sku") or f"MRD-ADM-{uuid.uuid4().hex[:4].upper()}").strip().upper()
        now = utc_now_iso()
        category = str(data.get("category", "Electronics")).strip() or "Electronics"
        base_price = max(1.0, float(data.get("base_price", 499)))
        compare_at = data.get("compare_at_price")
        compare_at_val = float(compare_at) if compare_at not in (None, "", 0) else None
        stock_qty = max(0, int(data.get("stock_qty", 25)))
        image_path = str(data.get("image_path") or "assets/charger.svg").strip()
        summary = str(data.get("summary") or f"Curated {category.lower()} essential added via Meridian Admin Console.").strip()
        badge = data.get("badge") or "New Arrival"
        tags = data.get("tags") or [category.lower(), "new", "deal"]
        specs = data.get("specs") or {"Warranty": "1 Year", "Origin": "Meridian Assured"}
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT INTO products (
                    id, slug, name, category, base_price, compare_at_price,
                    rating, review_count, stock_qty, sku, badge, image_path,
                    summary, specs_json, tags_json, demand_index, featured, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, 4.6, 1, ?, ?, ?, ?, ?, ?, ?, 1.05, 0, ?)
                """,
                (pid, slug, name, category, base_price, compare_at_val, stock_qty, sku, badge, image_path, summary, json.dumps(specs), json.dumps(tags), now),
            )
            conn.commit()
        return self.get_product(pid)  # type: ignore[return-value]

    def update_product(self, product_id: str, patch: dict[str, Any]) -> dict[str, Any] | None:
        allowed = {"name", "category", "base_price", "compare_at_price", "stock_qty", "badge", "summary"}
        sets = []
        vals: list[Any] = []
        for k, v in patch.items():
            if k not in allowed:
                continue
            if k in ("base_price", "compare_at_price"):
                v = float(v) if v not in (None, "") else None
            elif k == "stock_qty":
                v = max(0, int(v))
            sets.append(f"{k} = ?")
            vals.append(v)
        if not sets:
            return self.get_product(product_id)
        vals.append(product_id)
        with self._lock, self._connect() as conn:
            conn.execute(f"UPDATE products SET {', '.join(sets)} WHERE id = ?", vals)
            conn.commit()
        return self.get_product(product_id)

    def delete_product(self, product_id: str) -> bool:
        with self._lock, self._connect() as conn:
            cur = conn.execute("DELETE FROM products WHERE id = ?", (product_id,))
            conn.execute("DELETE FROM reviews WHERE product_id = ?", (product_id,))
            conn.commit()
            return cur.rowcount > 0

    def stats(self) -> dict[str, Any]:
        with self._lock, self._connect() as conn:
            products_count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
            orders_count = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
            low_stock = conn.execute("SELECT COUNT(*) FROM products WHERE stock_qty <= 12").fetchone()[0]
            revenue = conn.execute("SELECT COALESCE(SUM(total_amount), 0) FROM orders").fetchone()[0]
            return {
                "engine": "SQLite3 (MySQL-compatible schema.sql)",
                "cloud_equivalent": "Amazon RDS MySQL",
                "products_count": int(products_count),
                "orders_count": int(orders_count),
                "low_stock_skus": int(low_stock),
                "gross_revenue": round(float(revenue), 2),
                "file": self.db_path.name,
            }


class DynamoKVStore:
    """Thread-safe key-value document store mirroring Amazon DynamoDB."""

    def __init__(self, kv_path: Path) -> None:
        self.kv_path = kv_path
        self._lock = threading.RLock()
        self.kv_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.kv_path.exists():
            self._write({"carts": {}, "wishlists": {}, "sessions": {}, "ab_experiments": {}})

    def _read(self) -> dict[str, Any]:
        return json.loads(self.kv_path.read_text(encoding="utf-8"))

    def _write(self, payload: dict[str, Any]) -> None:
        self.kv_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    def get_session(self, session_id: str) -> dict[str, Any]:
        with self._lock:
            db = self._read()
            sessions = db.setdefault("sessions", {})
            if session_id not in sessions:
                variant = "A" if hash(session_id) % 2 == 0 else "B"
                sessions[session_id] = {
                    "created_at": utc_now_iso(),
                    "ab_variant": variant,
                    "member_tier": "standard",
                    "viewed_categories": [],
                    "recent_views": [],
                }
                self._write(db)
            return dict(sessions[session_id])

    def update_session(self, session_id: str, **updates: Any) -> dict[str, Any]:
        with self._lock:
            db = self._read()
            sessions = db.setdefault("sessions", {})
            session = sessions.setdefault(
                session_id,
                {
                    "created_at": utc_now_iso(),
                    "ab_variant": "A",
                    "member_tier": "standard",
                    "viewed_categories": [],
                    "recent_views": [],
                },
            )
            session.update(updates)
            self._write(db)
            return dict(session)

    def record_view(self, session_id: str, product_id: str, category: str) -> dict[str, Any]:
        with self._lock:
            db = self._read()
            sessions = db.setdefault("sessions", {})
            session = sessions.setdefault(
                session_id,
                {
                    "created_at": utc_now_iso(),
                    "ab_variant": "A",
                    "member_tier": "standard",
                    "viewed_categories": [],
                    "recent_views": [],
                },
            )
            recent = [pid for pid in session.get("recent_views", []) if pid != product_id]
            recent.insert(0, product_id)
            session["recent_views"] = recent[:8]

            cats = session.get("viewed_categories", [])
            if category not in cats:
                cats.insert(0, category)
            session["viewed_categories"] = cats[:5]
            self._write(db)
            return dict(session)

    def get_cart(self, session_id: str) -> dict[str, int]:
        with self._lock:
            db = self._read()
            return dict(db.get("carts", {}).get(session_id, {}))

    def set_cart_item(self, session_id: str, product_id: str, quantity: int) -> dict[str, int]:
        with self._lock:
            db = self._read()
            carts = db.setdefault("carts", {})
            cart = carts.setdefault(session_id, {})
            if quantity <= 0:
                cart.pop(product_id, None)
            else:
                cart[product_id] = min(int(quantity), 20)
            self._write(db)
            return dict(cart)

    def clear_cart(self, session_id: str) -> None:
        with self._lock:
            db = self._read()
            db.setdefault("carts", {})[session_id] = {}
            self._write(db)

    def get_wishlist(self, session_id: str) -> list[str]:
        with self._lock:
            db = self._read()
            return list(db.get("wishlists", {}).get(session_id, []))

    def toggle_wishlist(self, session_id: str, product_id: str) -> list[str]:
        with self._lock:
            db = self._read()
            wl = db.setdefault("wishlists", {}).setdefault(session_id, [])
            if product_id in wl:
                wl.remove(product_id)
            else:
                wl.append(product_id)
            self._write(db)
            return list(wl)

    def get_experiments(self) -> dict[str, Any]:
        with self._lock:
            return dict(self._read().get("ab_experiments", {}))

    def set_auth_token(self, token: str, user_id: str) -> None:
        with self._lock:
            db = self._read()
            tokens = db.setdefault("auth_tokens", {})
            tokens[token] = {"user_id": user_id, "issued_at": utc_now_iso()}
            self._write(db)

    def get_user_id_by_token(self, token: str | None) -> str | None:
        if not token:
            return None
        with self._lock:
            entry = self._read().get("auth_tokens", {}).get(token)
            return entry.get("user_id") if isinstance(entry, dict) else None

    def delete_auth_token(self, token: str | None) -> None:
        if not token:
            return
        with self._lock:
            db = self._read()
            db.setdefault("auth_tokens", {}).pop(token, None)
            self._write(db)

    def stats(self) -> dict[str, Any]:
        with self._lock:
            db = self._read()
            return {
                "engine": "JSON Key-Value Document Store",
                "cloud_equivalent": "Amazon DynamoDB",
                "active_sessions": len(db.get("sessions", {})),
                "active_carts": sum(1 for c in db.get("carts", {}).values() if c),
                "wishlist_records": sum(len(w) for w in db.get("wishlists", {}).values()),
                "experiments_running": len(db.get("ab_experiments", {})),
                "file": self.kv_path.name,
            }


class S3ObjectStore:
    """Local object storage mirroring Amazon S3 buckets."""

    def __init__(self, bucket_root: Path) -> None:
        self.bucket_root = bucket_root
        self.bucket_name = "meridian-prod-assets-us-east-1"
        self.bucket_root.mkdir(parents=True, exist_ok=True)
        (self.bucket_root / "assets").mkdir(exist_ok=True)
        (self.bucket_root / "receipts").mkdir(exist_ok=True)

    def put_json(self, key: str, payload: dict[str, Any]) -> str:
        clean_key = key.lstrip("/")
        target = self.bucket_root / clean_key
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        return f"s3://{self.bucket_name}/{clean_key}"

    def get_json(self, key: str) -> dict[str, Any] | None:
        clean_key = key.lstrip("/").replace("..", "")
        target = (self.bucket_root / clean_key).resolve()
        if not str(target).startswith(str(self.bucket_root.resolve())) or not target.is_file():
            return None
        return json.loads(target.read_text(encoding="utf-8"))

    def list_objects(self, limit: int = 30) -> list[dict[str, Any]]:
        objs: list[dict[str, Any]] = []
        for path in sorted(self.bucket_root.rglob("*")):
            if path.is_file():
                rel = path.relative_to(self.bucket_root).as_posix()
                stat = path.stat()
                objs.append(
                    {
                        "key": rel,
                        "size_bytes": stat.st_size,
                        "modified_at": datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc)
                        .replace(microsecond=0)
                        .isoformat()
                        .replace("+00:00", "Z"),
                    }
                )
        return objs[:limit]

    def stats(self) -> dict[str, Any]:
        objects = [p for p in self.bucket_root.rglob("*") if p.is_file()]
        total_bytes = sum(p.stat().st_size for p in objects)
        receipts = [p for p in (self.bucket_root / "receipts").glob("*.json")]
        return {
            "engine": "Local Bucket Object Store",
            "cloud_equivalent": "Amazon S3",
            "bucket": self.bucket_name,
            "objects_count": len(objects),
            "receipts_count": len(receipts),
            "total_size_kb": round(total_bytes / 1024, 2),
        }


class RedshiftWarehouse:
    """Append-only event log & analytical aggregator mirroring Kinesis -> Redshift."""

    def __init__(self, log_path: Path) -> None:
        self.log_path = log_path
        self._lock = threading.RLock()
        self.log_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.log_path.exists():
            self.log_path.write_text("", encoding="utf-8")

    def ingest_event(self, event_type: str, session_id: str, variant: str, payload: dict[str, Any]) -> dict[str, Any]:
        record = {
            "event_id": f"ev-{uuid.uuid4().hex[:8]}",
            "timestamp": utc_now_iso(),
            "type": event_type,
            "session_id": session_id,
            "variant": variant,
            **payload,
        }
        with self._lock:
            with self.log_path.open("a", encoding="utf-8") as fh:
                fh.write(json.dumps(record) + "\n")
        return record

    def read_events(self, limit: int = 1000) -> list[dict[str, Any]]:
        with self._lock:
            lines = [ln for ln in self.log_path.read_text(encoding="utf-8").splitlines() if ln.strip()]
        parsed = []
        for ln in lines[-limit:]:
            try:
                parsed.append(json.loads(ln))
            except json.JSONDecodeError:
                continue
        return parsed

    def query_analytics(self) -> dict[str, Any]:
        events = self.read_events(limit=5000)
        type_counts = Counter(e.get("type", "unknown") for e in events)
        query_counts = Counter(
            str(e.get("query", "")).strip().lower()
            for e in events
            if e.get("type") == "search" and e.get("query")
        )
        cat_counts = Counter(
            str(e.get("category"))
            for e in events
            if e.get("type") == "product_view" and e.get("category")
        )

        # A/B Funnel metrics per variant
        variant_stats: dict[str, dict[str, Any]] = {}
        for variant in ("A", "B"):
            ve = [e for e in events if e.get("variant") == variant]
            sessions_seen = {e.get("session_id") for e in ve if e.get("session_id")}
            cart_sessions = {e.get("session_id") for e in ve if e.get("type") == "add_to_cart" and e.get("session_id")}
            buyers = {e.get("session_id") for e in ve if e.get("type") == "purchase" and e.get("session_id")}
            revenue = sum(float(e.get("total", 0)) for e in ve if e.get("type") == "purchase")
            denom = max(len(sessions_seen), 1)
            variant_stats[variant] = {
                "variant": variant,
                "sessions": len(sessions_seen),
                "events": len(ve),
                "add_to_cart_rate": round((len(cart_sessions) / denom) * 100, 1),
                "conversion_rate": round((len(buyers) / denom) * 100, 1),
                "purchases": sum(1 for e in ve if e.get("type") == "purchase"),
                "revenue": round(revenue, 2),
            }

        recent_stream = list(reversed(events[-14:]))
        return {
            "total_events": len(events),
            "funnel": {
                "page_views": type_counts.get("page_view", 0),
                "searches": type_counts.get("search", 0),
                "product_views": type_counts.get("product_view", 0),
                "add_to_cart": type_counts.get("add_to_cart", 0),
                "purchases": type_counts.get("purchase", 0),
            },
            "top_queries": [{"query": q, "count": c} for q, c in query_counts.most_common(6)],
            "top_categories": [{"category": k, "views": v} for k, v in cat_counts.most_common(6)],
            "ab_results": variant_stats,
            "recent_events": recent_stream,
        }

    def stats(self) -> dict[str, Any]:
        events = self.read_events(limit=5000)
        return {
            "engine": "Append-Only JSONL Warehouse",
            "cloud_equivalent": "Amazon Kinesis + Redshift",
            "total_events": len(events),
            "file": self.log_path.name,
        }
