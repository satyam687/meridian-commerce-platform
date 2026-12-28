/* Advanced API client: auth tokens, reviews, faceted search, tracking, S3 receipts, admin CRUD */

(function () {
  const store = window.meridianStore;
  const seed = window.MERIDIAN_SEED;

  async function request(path, options = {}) {
    const t0 = performance.now();
    const method = options.method || "GET";
    const state = store.getState();
    const headers = {
      "X-Session-Id": state.sessionId,
      ...(state.authToken ? { Authorization: `Bearer ${state.authToken}` } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    };
    if (window.location.protocol === "file:") throw new Error("Offline mode");
    const res = await fetch(path, {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const latencyMs = Math.round((performance.now() - t0) * 10) / 10;
    store.dispatch({ type: "SET_API_STATUS", online: true, latencyMs });
    store.dispatch({
      type: "LOG_REQUEST",
      entry: {
        time: new Date().toLocaleTimeString(),
        method,
        path,
        status: res.status,
        latencyMs,
        cache: res.headers.get("X-Edge-Cache") || "BYPASS",
        reqId: res.headers.get("X-Request-Id") || "-",
        rl: res.headers.get("X-RateLimit-Remaining") || "—",
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  window.meridianApi = {
    async fetchProducts(category = "All") {
      try {
        const qs = category && category !== "All" ? `?category=${encodeURIComponent(category)}` : "";
        return await request(`/api/products${qs}`);
      } catch {
        store.dispatch({ type: "SET_API_STATUS", online: false, latencyMs: 0.3 });
        return { categories: [], total: seed.products.length, ab_variant: "A", member_tier: "standard", products: seed.products };
      }
    },
    async fetchProductDetail(id) {
      return request(`/api/products/${encodeURIComponent(id)}`);
    },
    async fetchReviews(productId) {
      return request(`/api/products/${encodeURIComponent(productId)}/reviews`);
    },
    async submitReview(productId, payload) {
      return request(`/api/products/${encodeURIComponent(productId)}/reviews`, { method: "POST", body: payload });
    },
    async fetchRecentViews() {
      try { return await request("/api/recent-views"); } catch { return { items: [] }; }
    },
    async search(query, category = "All", sort = "relevance", facets = {}) {
      const qs = new URLSearchParams({ q: query || "", category: category || "All", sort: sort || "relevance" });
      if (facets.minPrice) qs.set("min_price", String(facets.minPrice));
      if (facets.maxPrice) qs.set("max_price", String(facets.maxPrice));
      if (facets.minRating) qs.set("min_rating", String(facets.minRating));
      if (facets.inStockOnly) qs.set("in_stock", "1");
      return request(`/api/search?${qs.toString()}`);
    },
    async fetchRecommendations(limit = 4, productId = null) {
      const qs = new URLSearchParams({ limit: String(limit) });
      if (productId) qs.set("product_id", productId);
      return request(`/api/recommendations?${qs.toString()}`);
    },
    async fetchCart() { return request("/api/cart"); },
    async updateCart(productId, quantity = 1, mode = "add") {
      return request("/api/cart", { method: "POST", body: { product_id: productId, quantity, mode } });
    },
    async applyCoupon(code, value = 0) {
      return request("/api/coupon", { method: "POST", body: { code, value } });
    },
    async updateLocation(location) {
      return request("/api/location", { method: "POST", body: { location } });
    },
    async toggleWishlist(productId) {
      return request("/api/wishlist/toggle", { method: "POST", body: { product_id: productId } });
    },
    async fetchWishlist() { return request("/api/wishlist"); },
    async setExperiment({ variant, memberTier }) {
      return request("/api/ab-test", { method: "POST", body: { variant, member_tier: memberTier } });
    },
    async register(payload) { return request("/api/auth/register", { method: "POST", body: payload }); },
    async login(payload) { return request("/api/auth/login", { method: "POST", body: payload }); },
    async logout() { return request("/api/auth/logout", { method: "POST" }); },
    async fetchMe() { return request("/api/auth/me"); },
    async checkout(payload) { return request("/api/orders", { method: "POST", body: payload }); },
    async fetchOrders() { return request("/api/orders"); },
    async advanceOrder(orderId) { return request(`/api/orders/${encodeURIComponent(orderId)}/advance`, { method: "POST" }); },
    async fetchReceipt(fileName) { return request(`/api/receipts/${encodeURIComponent(fileName)}`); },
    async fetchArchitecture() { return request("/api/architecture"); },
    async fetchAnalytics() { return request("/api/analytics"); },
    async fetchStorageInspector() { return request("/api/storage/inspector"); },
    async fetchGatewayHealth() {
      try {
        const res = await fetch("/gateway/health");
        if (!res.ok) return null;
        return await res.json();
      } catch { return null; }
    },
    async fetchAdminOverview() { return request("/api/admin/overview"); },
    async createProduct(payload) { return request("/api/admin/products", { method: "POST", body: payload }); },
    async updateProduct(id, patch) { return request(`/api/admin/products/${encodeURIComponent(id)}`, { method: "PATCH", body: patch }); },
    async deleteProduct(id) { return request(`/api/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" }); },
    async trackEvent(type, payload = {}) {
      try { await request("/api/events", { method: "POST", body: { type, payload } }); } catch {}
    },
  };
})();
