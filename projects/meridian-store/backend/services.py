"""Decoupled domain services mirroring Meridian's API-first microservice design:
- PricingService        (inventory/demand curve + member tier)
- SearchService         (weighted BM25-inspired ranking + score breakdown)
- RecommendationService (affinity + co-view + A/B variant weight strategy)
- MetricsService        (CloudWatch-style live telemetry buffer)
"""

from __future__ import annotations

import re
import threading
import time
from collections import Counter, deque
from typing import Any


class PricingService:
    """Dynamic pricing API balancing stock scarcity, demand index, and member tier."""

    def compute_price(self, product: dict[str, Any], member_tier: str = "standard", ab_variant: str = "A") -> dict[str, Any]:
        base = float(product["base_price"])
        stock = int(product["stock_qty"])
        demand = float(product.get("demand_index", 1.0))

        # Slight dynamic surge/promo signal based on stock + demand
        adjustment_pct = 0.0
        reason = "Standard catalog price"
        if stock <= 10 and demand >= 1.15:
            adjustment_pct = 0.03
            reason = "High demand & low stock (+3%)"
        elif stock >= 40:
            adjustment_pct = -0.05
            reason = "Overstock optimization (-5%)"
        elif ab_variant == "B" and demand >= 1.08:
            adjustment_pct = -0.04
            reason = "Experiment B velocity promo (-4%)"

        dynamic_price = round(base * (1.0 + adjustment_pct))
        member_discount = 0
        if member_tier == "prime":
            member_discount = round(dynamic_price * 0.05)
        final_price = max(1, dynamic_price - member_discount)

        return {
            "product_id": product["id"],
            "base_price": round(base),
            "dynamic_price": dynamic_price,
            "member_tier": member_tier,
            "member_discount": member_discount,
            "final_price": final_price,
            "compare_at_price": round(product["compare_at_price"]) if product.get("compare_at_price") else None,
            "adjustment_pct": round(adjustment_pct * 100, 1),
            "signal": reason,
        }


class SearchService:
    """Decoupled search & ranking engine with transparent relevance breakdown."""

    @staticmethod
    def _tokenize(text: str) -> list[str]:
        return [tok for tok in re.split(r"[^a-z0-9]+", text.lower()) if len(tok) > 1]

    def search(
        self,
        products: list[dict[str, Any]],
        query: str,
        category: str | None = None,
        sort: str = "relevance",
        pricing_service: PricingService | None = None,
        member_tier: str = "standard",
        ab_variant: str = "A",
        max_price: float | None = None,
        min_price: float | None = None,
        min_rating: float | None = None,
        in_stock: bool = False,
    ) -> dict[str, Any]:
        t0 = time.perf_counter()
        filtered = products
        if category and category.lower() != "all":
            filtered = [p for p in filtered if p["category"].lower() == category.lower()]
        if max_price is not None and max_price > 0:
            filtered = [p for p in filtered if float(p["base_price"]) <= max_price]
        if min_price is not None and min_price > 0:
            filtered = [p for p in filtered if float(p["base_price"]) >= min_price]
        if min_rating is not None and min_rating > 0:
            filtered = [p for p in filtered if float(p["rating"]) >= min_rating]
        if in_stock:
            filtered = [p for p in filtered if int(p["stock_qty"]) > 0]

        tokens = self._tokenize(query or "")
        results: list[dict[str, Any]] = []

        for p in filtered:
            title_l = p["name"].lower()
            cat_l = p["category"].lower()
            tags_l = " ".join(p.get("tags", [])).lower()
            summary_l = p["summary"].lower()

            title_score = 0.0
            tag_score = 0.0
            cat_score = 0.0
            body_score = 0.0

            if tokens:
                for tok in tokens:
                    if tok in title_l:
                        title_score += 4.0
                    if tok in cat_l:
                        cat_score += 2.5
                    if tok in tags_l:
                        tag_score += 2.0
                    if tok in summary_l:
                        body_score += 1.0
                if query.strip().lower() in title_l:
                    title_score += 3.0

            # Quality / popularity prior
            quality_prior = round((float(p["rating"]) - 4.0) * 1.4 + min(int(p["review_count"]) / 1000.0, 1.2), 2)
            demand_prior = round((float(p.get("demand_index", 1.0)) - 0.9) * 2.0, 2)
            raw_text_score = title_score + cat_score + tag_score + body_score

            if tokens and raw_text_score == 0:
                continue

            total_score = round(raw_text_score + quality_prior + demand_prior, 2)
            enriched = dict(p)
            if pricing_service:
                enriched["pricing"] = pricing_service.compute_price(p, member_tier=member_tier, ab_variant=ab_variant)
            enriched["ranking"] = {
                "score": total_score,
                "text_match": round(raw_text_score, 2),
                "quality_prior": quality_prior,
                "demand_boost": demand_prior,
                "model": "hybrid-bm25-v1",
            }
            results.append(enriched)

        if sort == "price_asc":
            results.sort(key=lambda x: x.get("pricing", {}).get("final_price", x["base_price"]))
        elif sort == "price_desc":
            results.sort(key=lambda x: x.get("pricing", {}).get("final_price", x["base_price"]), reverse=True)
        elif sort == "rating":
            results.sort(key=lambda x: (x["rating"], x["review_count"]), reverse=True)
        else:
            results.sort(key=lambda x: x["ranking"]["score"], reverse=True)

        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
        return {
            "query": query,
            "category": category or "All",
            "sort": sort,
            "total": len(results),
            "engine": "meridian-search-ranker-v1",
            "latency_ms": elapsed_ms,
            "results": results,
        }


class RecommendationService:
    """Personalized ranking & recommendation API driven by session affinity and A/B strategy."""

    def recommend(
        self,
        products: list[dict[str, Any]],
        session: dict[str, Any],
        cart_ids: set[str],
        pricing_service: PricingService,
        limit: int = 4,
        context_product_id: str | None = None,
    ) -> dict[str, Any]:
        variant = session.get("ab_variant", "A")
        member_tier = session.get("member_tier", "standard")
        viewed_cats = set(session.get("viewed_categories", []))
        recent_views = list(session.get("recent_views", []))

        context_cat = None
        if context_product_id:
            for p in products:
                if p["id"] == context_product_id:
                    context_cat = p["category"]
                    break

        scored: list[dict[str, Any]] = []
        for p in products:
            if p["id"] == context_product_id or p["id"] in cart_ids:
                continue

            affinity = 0.0
            reasons: list[str] = []
            if context_cat and p["category"] == context_cat:
                affinity += 3.2
                reasons.append(f"Pairs with {context_cat} gear")
            elif p["category"] in viewed_cats:
                affinity += 2.2
                reasons.append(f"Matches your {p['category']} interest")

            rating_score = float(p["rating"]) * 0.9
            demand_score = float(p.get("demand_index", 1.0)) * (2.6 if variant == "B" else 1.4)
            discount_bonus = 0.0
            if p.get("compare_at_price") and variant == "B":
                discount_bonus = 1.6
                reasons.append("High-value deal")
            if p["id"] in recent_views:
                affinity += 0.6

            if not reasons:
                reasons.append("Top rated this week" if variant == "A" else "Trending conversion pick")

            score = round(affinity + rating_score + demand_score + discount_bonus, 2)
            item = dict(p)
            item["pricing"] = pricing_service.compute_price(p, member_tier=member_tier, ab_variant=variant)
            item["rec_meta"] = {
                "score": score,
                "strategy": "conversion_boost" if variant == "B" else "balanced_editorial",
                "reason": reasons[0],
            }
            scored.append(item)

        scored.sort(key=lambda x: x["rec_meta"]["score"], reverse=True)
        return {
            "strategy": "conversion_boost" if variant == "B" else "balanced_editorial",
            "ab_variant": variant,
            "model": "meridian-recs-v2 (local SageMaker mirror)",
            "items": scored[:limit],
        }


class MetricsService:
    """CloudWatch-style in-memory telemetry collector for API latency & cache hits."""

    def __init__(self, max_samples: int = 200) -> None:
        self._lock = threading.RLock()
        self._latencies: deque[float] = deque(maxlen=max_samples)
        self._endpoints: Counter[str] = Counter()
        self._status_counts: Counter[int] = Counter()
        self._cache_hits = 0
        self._cache_misses = 0
        self._started_at = time.time()

    def record(self, path: str, status: int, latency_ms: float, cache_hit: bool = False) -> None:
        with self._lock:
            self._latencies.append(round(latency_ms, 2))
            self._endpoints[path] += 1
            self._status_counts[status] += 1
            if cache_hit:
                self._cache_hits += 1
            else:
                self._cache_misses += 1

    def snapshot(self) -> dict[str, Any]:
        with self._lock:
            samples = sorted(self._latencies)
            total = len(samples)
            avg_ms = round(sum(samples) / total, 2) if total else 0.0
            p95_idx = min(total - 1, int(total * 0.95)) if total else 0
            p95_ms = samples[p95_idx] if total else 0.0
            total_cache = self._cache_hits + self._cache_misses
            hit_rate = round((self._cache_hits / total_cache) * 100, 1) if total_cache else 0.0
            return {
                "service": "meridian-python-api",
                "uptime_seconds": int(time.time() - self._started_at),
                "requests_total": sum(self._endpoints.values()),
                "avg_latency_ms": avg_ms,
                "p95_latency_ms": p95_ms,
                "edge_cache_hit_rate": hit_rate,
                "status_breakdown": {str(k): v for k, v in sorted(self._status_counts.items())},
                "top_endpoints": [{"path": p, "hits": c} for p, c in self._endpoints.most_common(8)],
                "recent_latencies_ms": list(self._latencies)[-20:],
            }
