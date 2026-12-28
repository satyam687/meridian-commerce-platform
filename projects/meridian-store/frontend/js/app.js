/* Application controller for Meridian.in Advanced Platform */

(function () {
  const store = window.meridianStore;
  const api = window.meridianApi;
  const ui = window.meridianUI;

  const $ = (id) => document.getElementById(id);
  const SPIN_PRIZES = [
    { code: "SPIN50", value: 50 },
    { code: "SPIN100", value: 100 },
    { code: "SPIN150", value: 150 },
    { code: "SPIN300", value: 300 },
    { code: "LOOT75", value: 75 },
    { code: "FEST200", value: 200 },
  ];

  function toast(message) {
    const id = Math.random().toString(36).slice(2);
    store.dispatch({ type: "ADD_TOAST", toast: { id, message } });
    setTimeout(() => store.dispatch({ type: "REMOVE_TOAST", id }), 3200);
  }

  function render(state) {
    document.documentElement.setAttribute("data-theme", state.theme);
    const activeId = document.activeElement?.id;
    const isHeaderSearch = activeId === "header-search-input";
    const selStart = isHeaderSearch ? document.activeElement.selectionStart : 0;
    const liveVal = isHeaderSearch ? document.activeElement.value : null;

    $("site-header").innerHTML = ui.renderHeader(state);
    $("site-footer").innerHTML = ui.renderFooter(state);

    if (isHeaderSearch) {
      const inp = $("header-search-input");
      if (inp) {
        if (liveVal !== null) inp.value = liveVal;
        inp.focus();
        try { inp.setSelectionRange(selStart, selStart); } catch {}
      }
    }

    const main = $("site-main");
    if (state.route === "catalog") main.innerHTML = ui.renderCatalog(state);
    else if (state.route === "admin") main.innerHTML = ui.renderAdmin(state);
    else if (state.route === "architecture") main.innerHTML = ui.renderArchitecture(state);
    else if (state.route === "analytics") main.innerHTML = ui.renderAnalytics(state);
    else if (state.route === "orders") main.innerHTML = ui.renderOrders(state);
    else main.innerHTML = ui.renderHome(state);

    $("cart-drawer").innerHTML = ui.renderCartDrawer(state);
    $("cart-drawer").classList.toggle("open", state.cartOpen);
    $("cart-overlay").classList.toggle("open", state.cartOpen);

    $("wish-drawer").innerHTML = ui.renderWishlistDrawer(state);
    $("wish-drawer").classList.toggle("open", state.wishlistOpen);
    $("wish-overlay").classList.toggle("open", state.wishlistOpen);

    $("menu-drawer").innerHTML = ui.renderMenuDrawer(state);
    $("menu-drawer").classList.toggle("open", state.menuOpen);
    $("menu-overlay").classList.toggle("open", state.menuOpen);

    const pOpen = Boolean(state.activeProduct);
    if (pOpen) $("product-modal").innerHTML = ui.renderProductModal(state);
    $("product-modal-backdrop").classList.toggle("open", pOpen);

    if (state.locationOpen) $("location-modal").innerHTML = ui.renderLocationModal(state);
    $("location-modal-backdrop").classList.toggle("open", state.locationOpen);

    if (state.authOpen) $("auth-modal").innerHTML = ui.renderAuthModal(state);
    $("auth-modal-backdrop").classList.toggle("open", state.authOpen);

    if (state.compareOpen) $("compare-modal").innerHTML = ui.renderCompareModal(state);
    $("compare-modal-backdrop").classList.toggle("open", state.compareOpen);

    if (state.shortcutsOpen) $("shortcuts-modal").innerHTML = ui.renderShortcutsModal();
    $("shortcuts-modal-backdrop").classList.toggle("open", state.shortcutsOpen);

    const tray = $("compare-tray");
    tray.innerHTML = ui.renderCompareTray(state);
    tray.classList.toggle("open", state.compareIds.length > 0 && !state.compareOpen);

    $("toast-stack").innerHTML = state.toasts.map((t) => `<div class="toast">${t.message}</div>`).join("");
  }

  store.subscribe(render);

  async function refreshCatalogAll() {
    const [catalog, recs, recent] = await Promise.all([
      api.fetchProducts("All"),
      api.fetchRecommendations(4),
      api.fetchRecentViews(),
    ]);
    store.dispatch({ type: "SET_CATALOG", products: catalog.products, categories: catalog.categories, abVariant: catalog.ab_variant, memberTier: catalog.member_tier });
    store.dispatch({ type: "SET_RECOMMENDATIONS", items: recs.items, strategy: recs.strategy });
    store.dispatch({ type: "SET_RECENT_VIEWS", items: recent.items || [] });
  }

  async function runSearch() {
    const s = store.getState();
    const res = await api.search(s.searchQuery, s.activeCategory, s.searchSort, {
      minPrice: s.minPrice, maxPrice: s.maxPrice, minRating: s.minRating, inStockOnly: s.inStockOnly,
    });
    store.dispatch({ type: "SET_SEARCH", results: res.results, meta: { latency_ms: res.latency_ms, engine: res.engine, total: res.total } });
  }

  async function loadRouteData(route) {
    if (route === "catalog") {
      await runSearch();
    } else if (route === "admin") {
      store.dispatch({ type: "SET_ADMIN", data: await api.fetchAdminOverview() });
    } else if (route === "architecture") {
      const [arch, storage, gw] = await Promise.all([api.fetchArchitecture(), api.fetchStorageInspector(), api.fetchGatewayHealth()]);
      store.dispatch({ type: "SET_ARCHITECTURE", architecture: arch });
      store.dispatch({ type: "SET_STORAGE_INSPECTOR", storageInspector: storage });
      store.dispatch({ type: "SET_GATEWAY_HEALTH", data: gw });
    } else if (route === "analytics") {
      store.dispatch({ type: "SET_ANALYTICS", analytics: await api.fetchAnalytics() });
    } else if (route === "orders") {
      const data = await api.fetchOrders();
      store.dispatch({ type: "SET_ORDERS", orders: data.orders || [] });
    } else {
      const [recs, recent] = await Promise.all([api.fetchRecommendations(4), api.fetchRecentViews()]);
      store.dispatch({ type: "SET_RECOMMENDATIONS", items: recs.items, strategy: recs.strategy });
      store.dispatch({ type: "SET_RECENT_VIEWS", items: recent.items || [] });
    }
    api.trackEvent("page_view", { page: route });
  }

  async function navigate(route) {
    store.dispatch({ type: "SET_MENU_OPEN", open: false });
    store.dispatch({ type: "SET_AUTH_OPEN", open: false });
    store.dispatch({ type: "SET_ROUTE", route });
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (location.hash !== `#${route}`) history.replaceState(null, "", `#${route}`);
    await loadRouteData(route);
  }

  function closeAllOverlays() {
    store.dispatch({ type: "SET_CART_OPEN", open: false });
    store.dispatch({ type: "SET_WISHLIST_OPEN", open: false });
    store.dispatch({ type: "SET_MENU_OPEN", open: false });
    store.dispatch({ type: "SET_LOCATION_OPEN", open: false });
    store.dispatch({ type: "SET_AUTH_OPEN", open: false });
    store.dispatch({ type: "SET_COMPARE_OPEN", open: false });
    store.dispatch({ type: "SET_SHORTCUTS_OPEN", open: false });
    store.dispatch({ type: "SET_LANG_MENU", open: false });
    store.dispatch({ type: "SET_SUGGESTIONS", items: [], open: false });
    store.dispatch({ type: "SET_ACTIVE_PRODUCT", product: null });
  }

  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) {
      if (e.target === $("cart-overlay")) store.dispatch({ type: "SET_CART_OPEN", open: false });
      if (e.target === $("wish-overlay")) store.dispatch({ type: "SET_WISHLIST_OPEN", open: false });
      if (e.target === $("menu-overlay")) store.dispatch({ type: "SET_MENU_OPEN", open: false });
      if (e.target === $("product-modal-backdrop")) store.dispatch({ type: "SET_ACTIVE_PRODUCT", product: null });
      if (e.target === $("location-modal-backdrop")) store.dispatch({ type: "SET_LOCATION_OPEN", open: false });
      if (e.target === $("auth-modal-backdrop")) store.dispatch({ type: "SET_AUTH_OPEN", open: false });
      if (e.target === $("compare-modal-backdrop")) store.dispatch({ type: "SET_COMPARE_OPEN", open: false });
      if (e.target === $("shortcuts-modal-backdrop")) store.dispatch({ type: "SET_SHORTCUTS_OPEN", open: false });
      if (!e.target.closest(".mkt-search") && store.getState().suggestOpen) store.dispatch({ type: "SET_SUGGESTIONS", items: [], open: false });
      if (!e.target.closest(".lang-wrap") && store.getState().langMenuOpen) store.dispatch({ type: "SET_LANG_MENU", open: false });
      return;
    }

    const action = el.dataset.action;
    try {
      if (action === "nav") { e.preventDefault(); await navigate(el.dataset.route); }
      else if (action === "scroll-top") window.scrollTo({ top: 0, behavior: "smooth" });
      else if (action === "scroll-spin") {
        store.dispatch({ type: "SET_MENU_OPEN", open: false });
        if (store.getState().route !== "home") await navigate("home");
        setTimeout(() => $("spin-zone-card")?.scrollIntoView({ behavior: "smooth", inline: "center", block: "center" }), 100);
      } else if (action === "scroll-carousel") {
        $("hero-carousel-track")?.scrollBy({ left: Number(el.dataset.dir) * 520, behavior: "smooth" });
      } else if (action === "spin-wheel") {
        e.stopPropagation();
        const s = store.getState();
        if (s.wheelSpinning) return;
        const prize = SPIN_PRIZES[Math.floor(Math.random() * SPIN_PRIZES.length)];
        store.dispatch({ type: "SET_WHEEL", angle: s.wheelAngle + 1440 + Math.floor(Math.random() * 360), spinning: true });
        setTimeout(async () => {
          store.dispatch({ type: "SET_CART", cart: await api.applyCoupon(prize.code, prize.value) });
          store.dispatch({ type: "SET_WHEEL", spinning: false, prize });
          toast(`Won ₹${prize.value} off! Code: ${prize.code}`);
        }, 3250);
      } else if (action === "toggle-theme") {
        const next = store.getState().theme === "dark" ? "light" : "dark";
        try { localStorage.setItem("meridian_theme", next); } catch {}
        store.dispatch({ type: "SET_THEME", theme: next });
      } else if (action === "open-menu") store.dispatch({ type: "SET_MENU_OPEN", open: true });
      else if (action === "close-menu") store.dispatch({ type: "SET_MENU_OPEN", open: false });
      else if (action === "open-cart") store.dispatch({ type: "SET_CART_OPEN", open: true });
      else if (action === "close-cart") store.dispatch({ type: "SET_CART_OPEN", open: false });
      else if (action === "open-wish") store.dispatch({ type: "SET_WISHLIST_OPEN", open: true });
      else if (action === "close-wish") store.dispatch({ type: "SET_WISHLIST_OPEN", open: false });
      else if (action === "open-location") store.dispatch({ type: "SET_LOCATION_OPEN", open: true });
      else if (action === "close-location") store.dispatch({ type: "SET_LOCATION_OPEN", open: false });
      else if (action === "open-auth") store.dispatch({ type: "SET_AUTH_OPEN", open: true });
      else if (action === "close-auth") store.dispatch({ type: "SET_AUTH_OPEN", open: false });
      else if (action === "auth-mode") store.dispatch({ type: "SET_AUTH_OPEN", open: true, mode: el.dataset.mode });
      else if (action === "logout") {
        await api.logout();
        try { localStorage.removeItem("meridian_auth_token"); } catch {}
        store.dispatch({ type: "SET_AUTH", token: null, user: null });
        store.dispatch({ type: "SET_AUTH_OPEN", open: false });
        toast("Signed out");
      } else if (action === "open-shortcuts") { store.dispatch({ type: "SET_MENU_OPEN", open: false }); store.dispatch({ type: "SET_SHORTCUTS_OPEN", open: true }); }
      else if (action === "close-shortcuts") store.dispatch({ type: "SET_SHORTCUTS_OPEN", open: false });
      else if (action === "toggle-lang-menu") store.dispatch({ type: "SET_LANG_MENU", open: !store.getState().langMenuOpen });
      else if (action === "set-lang") {
        try { localStorage.setItem("meridian_lang", el.dataset.lang); } catch {}
        store.dispatch({ type: "SET_LANG", lang: el.dataset.lang });
        toast(`Language: ${el.dataset.lang.toUpperCase()}`);
      } else if (action === "pick-location") {
        const res = await api.updateLocation(el.dataset.loc);
        store.dispatch({ type: "SET_LOCATION", location: res.location });
        store.dispatch({ type: "SET_LOCATION_OPEN", open: false });
        toast(`Delivering to ${res.location}`);
      } else if (action === "close-modal") store.dispatch({ type: "SET_ACTIVE_PRODUCT", product: null });
      else if (action === "pick-suggestion" || action === "open-product") {
        store.dispatch({ type: "SET_SUGGESTIONS", items: [], open: false });
        const id = el.dataset.id;
        const [detail, reviews] = await Promise.all([api.fetchProductDetail(id), api.fetchReviews(id)]);
        store.dispatch({ type: "SET_ACTIVE_PRODUCT", product: detail, reviews });
        store.dispatch({ type: "SET_RECENT_VIEWS", items: (await api.fetchRecentViews()).items || [] });
      } else if (action === "set-category") store.dispatch({ type: "SET_CATEGORY", category: el.dataset.category, maxPrice: null });
      else if (action === "browse-cat") {
        store.dispatch({ type: "SET_CATEGORY", category: el.dataset.category, maxPrice: null });
        store.dispatch({ type: "SET_SEARCH", query: "" });
        await navigate("catalog");
      } else if (action === "browse-price") {
        store.dispatch({ type: "SET_CATEGORY", category: "All", maxPrice: Number(el.dataset.max) });
        store.dispatch({ type: "SET_FACETS", minPrice: null, maxPrice: Number(el.dataset.max) });
        store.dispatch({ type: "SET_SEARCH", query: "" });
        await navigate("catalog");
      } else if (action === "set-price-facet") {
        store.dispatch({ type: "SET_FACETS", minPrice: el.dataset.min ? Number(el.dataset.min) : null, maxPrice: el.dataset.max ? Number(el.dataset.max) : null });
        await runSearch();
      } else if (action === "set-rating-facet") {
        store.dispatch({ type: "SET_FACETS", minRating: el.dataset.rating ? Number(el.dataset.rating) : null });
        await runSearch();
      } else if (action === "clear-search") {
        store.dispatch({ type: "SET_CATEGORY", category: "All", maxPrice: null });
        store.dispatch({ type: "SET_FACETS", minPrice: null, maxPrice: null, minRating: null, inStockOnly: false });
        store.dispatch({ type: "SET_SEARCH", query: "", sort: "relevance" });
        await runSearch();
      } else if (action === "toggle-compare") {
        e.stopPropagation();
        store.dispatch({ type: "TOGGLE_COMPARE", id: el.dataset.id });
      } else if (action === "open-compare") store.dispatch({ type: "SET_COMPARE_OPEN", open: true });
      else if (action === "close-compare") store.dispatch({ type: "SET_COMPARE_OPEN", open: false });
      else if (action === "clear-compare") store.dispatch({ type: "CLEAR_COMPARE" });
      else if (action === "add-cart") {
        e.stopPropagation();
        store.dispatch({ type: "SET_CART", cart: await api.updateCart(el.dataset.id, 1, "add") });
        toast("Added to cart");
      } else if (action === "buy-now") {
        e.stopPropagation();
        store.dispatch({ type: "SET_CART", cart: await api.updateCart(el.dataset.id, 1, "add") });
        store.dispatch({ type: "SET_ACTIVE_PRODUCT", product: null });
        store.dispatch({ type: "SET_CART_OPEN", open: true });
      } else if (action === "qty-cart") {
        store.dispatch({ type: "SET_CART", cart: await api.updateCart(el.dataset.id, Number(el.dataset.qty), "set") });
      } else if (action === "set-payment") {
        store.dispatch({ type: "SET_PAYMENT_METHOD", method: el.dataset.method });
      } else if (action === "toggle-wish") {
        e.stopPropagation();
        const res = await api.toggleWishlist(el.dataset.id);
        store.dispatch({ type: "SET_WISHLIST", productIds: res.product_ids });
        toast(res.product_ids.includes(el.dataset.id) ? "Saved to wishlist" : "Removed from wishlist");
      } else if (action === "switch-variant") {
        const res = await api.setExperiment({ variant: el.dataset.variant, memberTier: store.getState().memberTier });
        store.dispatch({ type: "SET_EXPERIMENT", variant: res.active_variant, memberTier: res.member_tier });
        await refreshCatalogAll();
        store.dispatch({ type: "SET_CART", cart: await api.fetchCart() });
        toast(`A/B Variant ${res.active_variant}`);
      } else if (action === "switch-tier") {
        const res = await api.setExperiment({ variant: store.getState().abVariant, memberTier: el.dataset.tier });
        store.dispatch({ type: "SET_EXPERIMENT", variant: res.active_variant, memberTier: res.member_tier });
        await refreshCatalogAll();
        store.dispatch({ type: "SET_CART", cart: await api.fetchCart() });
        toast(`Tier: ${res.member_tier.toUpperCase()}`);
      } else if (action === "advance-order") {
        const updated = await api.advanceOrder(el.dataset.id);
        const list = (await api.fetchOrders()).orders || [];
        store.dispatch({ type: "SET_ORDERS", orders: list });
        toast(`Order ${updated.id} → ${updated.status}`);
      } else if (action === "download-receipt") {
        const data = await api.fetchReceipt(el.dataset.file);
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = el.dataset.file;
        a.click();
        URL.revokeObjectURL(a.href);
        toast("Receipt downloaded");
      } else if (action === "print-invoice") {
        window.print();
      } else if (action === "refresh-arch") { await loadRouteData("architecture"); toast("Telemetry refreshed"); }
      else if (action === "refresh-analytics") { await loadRouteData("analytics"); toast("Warehouse refreshed"); }
      else if (action === "refresh-admin") { await loadRouteData("admin"); toast("Inventory refreshed"); }
      else if (action === "admin-save") {
        const id = el.dataset.id;
        const price = Number($(`adm-price-${id}`)?.value || 1);
        const stock = Number($(`adm-stock-${id}`)?.value || 0);
        await api.updateProduct(id, { base_price: price, stock_qty: stock });
        await Promise.all([refreshCatalogAll(), loadRouteData("admin")]);
        toast("SKU updated");
      } else if (action === "admin-restock") {
        const id = el.dataset.id;
        await api.updateProduct(id, { stock_qty: Number(el.dataset.cur) + 25 });
        await Promise.all([refreshCatalogAll(), loadRouteData("admin")]);
        toast("Restocked +25 units");
      } else if (action === "admin-del") {
        await api.deleteProduct(el.dataset.id);
        await Promise.all([refreshCatalogAll(), loadRouteData("admin")]);
        toast("SKU deleted");
      } else if (action === "submit-order") {
        const form = $("checkout-form");
        if (form && !form.reportValidity()) return;
        const payload = {
          customer_name: form.customer_name.value,
          customer_email: form.customer_email.value,
          shipping_city: form.shipping_city.value,
          payment_method: store.getState().paymentMethod,
        };
        const order = await api.checkout(payload);
        store.dispatch({ type: "SET_CART", cart: await api.fetchCart() });
        store.dispatch({ type: "SET_CART_OPEN", open: false });
        store.dispatch({ type: "SET_ORDERS", orders: [order, ...store.getState().orders] });
        toast(`Order ${order.id} placed via ${payload.payment_method}!`);
        await navigate("orders");
      }
    } catch (err) {
      toast(err.message || "Action failed");
    }
  });

  document.addEventListener("submit", async (e) => {
    try {
      if (e.target.id === "header-search-form") {
        e.preventDefault();
        store.dispatch({ type: "SET_SUGGESTIONS", items: [], open: false });
        const q = $("header-search-input")?.value || "";
        const rawCat = $("header-search-cat")?.value || "All";
        let cat = rawCat, maxP = null;
        if (rawCat === "Under ₹600") { cat = "All"; maxP = 600; }
        else if (rawCat === "Under ₹1500") { cat = "All"; maxP = 1500; }
        store.dispatch({ type: "SET_CATEGORY", category: cat, maxPrice: maxP });
        store.dispatch({ type: "SET_SEARCH", query: q });
        await navigate("catalog");
      } else if (e.target.id === "location-form") {
        e.preventDefault();
        const res = await api.updateLocation($("location-input").value.trim() || "Jabalpur 482001");
        store.dispatch({ type: "SET_LOCATION", location: res.location });
        store.dispatch({ type: "SET_LOCATION_OPEN", open: false });
        toast(`Delivering to ${res.location}`);
      } else if (e.target.id === "coupon-form") {
        e.preventDefault();
        const code = $("coupon-input").value.trim().toUpperCase();
        const cart = await api.applyCoupon(code, 0);
        store.dispatch({ type: "SET_CART", cart });
        toast(code ? `Coupon ${code} applied!` : "Coupon cleared");
      } else if (e.target.id === "auth-form") {
        e.preventDefault();
        const mode = e.target.dataset.mode;
        const payload = mode === "register"
          ? { full_name: e.target.full_name.value, email: e.target.email.value, password: e.target.password.value }
          : { email: e.target.email.value, password: e.target.password.value };
        try {
          const res = mode === "register" ? await api.register(payload) : await api.login(payload);
          try { localStorage.setItem("meridian_auth_token", res.token); } catch {}
          store.dispatch({ type: "SET_AUTH", token: res.token, user: res.user });
          store.dispatch({ type: "SET_AUTH_OPEN", open: false });
          await refreshCatalogAll();
          store.dispatch({ type: "SET_CART", cart: await api.fetchCart() });
          toast(`Welcome, ${res.user.full_name}!`);
        } catch (err) {
          const box = $("auth-error-box");
          if (box) box.innerHTML = `<div class="auth-err">${err.message}</div>`;
        }
      } else if (e.target.id === "review-form") {
        e.preventDefault();
        const pid = e.target.dataset.pid;
        await api.submitReview(pid, {
          rating: Number(e.target.rating.value),
          title: e.target.title.value,
          comment: e.target.comment.value,
        });
        const [detail, reviews] = await Promise.all([api.fetchProductDetail(pid), api.fetchReviews(pid)]);
        store.dispatch({ type: "SET_ACTIVE_PRODUCT", product: detail, reviews });
        await refreshCatalogAll();
        toast("Review submitted — thank you!");
      } else if (e.target.id === "admin-add-form") {
        e.preventDefault();
        await api.createProduct({
          name: e.target.name.value,
          category: e.target.category.value,
          base_price: Number(e.target.base_price.value),
          stock_qty: Number(e.target.stock_qty.value),
        });
        e.target.reset();
        await Promise.all([refreshCatalogAll(), loadRouteData("admin")]);
        toast("New product SKU created!");
      }
    } catch (err) {
      toast(err.message || "Request error");
    }
  });

  let suggestTimer = null;
  document.addEventListener("input", (e) => {
    if (e.target.id === "header-search-input") {
      const q = e.target.value;
      clearTimeout(suggestTimer);
      if (!q.trim()) { store.dispatch({ type: "SET_SUGGESTIONS", items: [], open: false }); return; }
      suggestTimer = setTimeout(async () => {
        const res = await api.search(q, "All", "relevance");
        store.dispatch({ type: "SET_SUGGESTIONS", items: (res.results || []).slice(0, 6), open: true });
      }, 160);
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target.dataset.action === "toggle-ranking") store.dispatch({ type: "TOGGLE_RANKING" });
    else if (e.target.dataset.action === "toggle-instock") { store.dispatch({ type: "SET_FACETS", inStockOnly: e.target.checked }); runSearch(); }
    else if (e.target.id === "catalog-sort-select") { store.dispatch({ type: "SET_SEARCH", sort: e.target.value }); runSearch(); }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllOverlays();
    else if (e.altKey && !e.shiftKey && e.key === "/") { e.preventDefault(); $("header-search-input")?.focus(); }
    else if (e.altKey && e.shiftKey) {
      const k = e.key.toLowerCase();
      if (k === "c") { e.preventDefault(); store.dispatch({ type: "SET_CART_OPEN", open: true }); }
      else if (k === "h") { e.preventDefault(); navigate("home"); }
      else if (k === "o") { e.preventDefault(); navigate("orders"); }
      else if (k === "z") { e.preventDefault(); store.dispatch({ type: "SET_SHORTCUTS_OPEN", open: !store.getState().shortcutsOpen }); }
    }
  });

  // Live Lightning Deal countdown timer (updates DOM pill directly every second — zero full re-render flicker!)
  setInterval(() => {
    const s = store.getState();
    const next = s.dealSecondsLeft > 0 ? s.dealSecondsLeft - 1 : 4 * 3600 + 21 * 60 + 18;
    const pill = $("deal-timer-pill");
    if (pill) pill.textContent = `Ends in ${ui.formatTimer(next)}`;
    s.dealSecondsLeft = next;
  }, 1000);

  async function init() {
    const valid = ["home", "catalog", "admin", "architecture", "analytics", "orders"];
    const h = (location.hash || "#home").replace("#", "");
    store.dispatch({ type: "SET_ROUTE", route: valid.includes(h) ? h : "home" });
    render(store.getState());

    await refreshCatalogAll();
    const [cart, wl, arch, me] = await Promise.all([
      api.fetchCart(),
      api.fetchWishlist(),
      api.fetchArchitecture(),
      api.fetchMe().catch(() => ({ user: null })),
    ]);
    store.dispatch({ type: "SET_CART", cart });
    store.dispatch({ type: "SET_WISHLIST", productIds: wl.product_ids || [] });
    store.dispatch({ type: "SET_ARCHITECTURE", architecture: arch });
    if (me?.user) store.dispatch({ type: "SET_AUTH", user: me.user });

    if (store.getState().route !== "home") await loadRouteData(store.getState().route);
    else api.trackEvent("page_view", { page: "storefront" });
  }

  init();
})();
