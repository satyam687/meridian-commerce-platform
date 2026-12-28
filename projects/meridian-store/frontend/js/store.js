/* Redux-style unidirectional state store for Meridian.in Advanced Platform */

(function () {
  function safeGet(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  }

  function getOrCreateSessionId() {
    let sid = safeGet("meridian_session_id", null);
    if (!sid) {
      sid = "sess-" + Math.random().toString(36).slice(2, 10);
      try { localStorage.setItem("meridian_session_id", sid); } catch {}
    }
    return sid;
  }

  function createStore(reducer, initialState) {
    let state = initialState;
    const listeners = new Set();
    return {
      getState: () => state,
      dispatch: (action) => {
        state = reducer(state, action);
        listeners.forEach((fn) => fn(state, action));
        return action;
      },
      subscribe: (fn) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
    };
  }

  const initialState = {
    sessionId: getOrCreateSessionId(),
    route: "home", // home | catalog | architecture | analytics | orders | admin
    theme: safeGet("meridian_theme", "light"),
    authToken: safeGet("meridian_auth_token", null),
    authUser: null,
    authOpen: false,
    authMode: "login", // login | register
    apiOnline: false,
    lastLatencyMs: null,
    abVariant: "A",
    memberTier: "standard",
    location: "Jabalpur 482001",
    language: safeGet("meridian_lang", "en-IN"),
    langMenuOpen: false,
    categories: [],
    activeCategory: "All",
    maxPrice: null,
    minPrice: null,
    minRating: null,
    inStockOnly: false,
    products: [],
    recentViews: [],
    recommendations: [],
    recStrategy: "balanced_editorial",
    searchQuery: "",
    searchSort: "relevance",
    searchResults: [],
    searchSuggestions: [],
    suggestOpen: false,
    searchMeta: { latency_ms: 0, engine: "meridian-search-ranker-v1", total: 0 },
    showRanking: false,
    cart: { items: [], item_count: 0, subtotal: 0, savings: 0, shipping_fee: 0, total: 0, coupon_code: null, coupon_discount: 0 },
    paymentMethod: "UPI",
    wishlist: [],
    wishlistOpen: false,
    compareIds: [],
    compareOpen: false,
    orders: [],
    adminData: null,
    architecture: null,
    analytics: null,
    storageInspector: null,
    gatewayHealth: null,
    requestLog: [],
    cartOpen: false,
    menuOpen: false,
    locationOpen: false,
    shortcutsOpen: false,
    wheelAngle: 0,
    wheelSpinning: false,
    wheelPrize: null,
    dealSecondsLeft: 4 * 3600 + 21 * 60 + 18,
    activeProduct: null,
    activeReviews: { total: 0, distribution: {}, reviews: [] },
    toasts: [],
  };

  function reducer(state, action) {
    switch (action.type) {
      case "SET_ROUTE": return { ...state, route: action.route };
      case "SET_THEME": return { ...state, theme: action.theme };
      case "SET_AUTH":
        return {
          ...state,
          authToken: action.token !== undefined ? action.token : state.authToken,
          authUser: action.user !== undefined ? action.user : state.authUser,
        };
      case "SET_AUTH_OPEN": return { ...state, authOpen: action.open, authMode: action.mode || state.authMode };
      case "SET_API_STATUS": return { ...state, apiOnline: action.online, lastLatencyMs: action.latencyMs ?? state.lastLatencyMs };
      case "SET_CATALOG":
        return {
          ...state,
          products: action.products,
          categories: action.categories,
          abVariant: action.abVariant ?? state.abVariant,
          memberTier: action.memberTier ?? state.memberTier,
        };
      case "SET_RECENT_VIEWS": return { ...state, recentViews: action.items };
      case "SET_CATEGORY":
        return {
          ...state,
          activeCategory: action.category,
          maxPrice: action.maxPrice !== undefined ? action.maxPrice : state.maxPrice,
        };
      case "SET_FACETS":
        return {
          ...state,
          minPrice: action.minPrice !== undefined ? action.minPrice : state.minPrice,
          maxPrice: action.maxPrice !== undefined ? action.maxPrice : state.maxPrice,
          minRating: action.minRating !== undefined ? action.minRating : state.minRating,
          inStockOnly: action.inStockOnly !== undefined ? action.inStockOnly : state.inStockOnly,
        };
      case "SET_LOCATION": return { ...state, location: action.location };
      case "SET_LOCATION_OPEN": return { ...state, locationOpen: action.open };
      case "SET_LANG": return { ...state, language: action.lang, langMenuOpen: false };
      case "SET_LANG_MENU": return { ...state, langMenuOpen: action.open };
      case "SET_SUGGESTIONS": return { ...state, searchSuggestions: action.items, suggestOpen: action.open };
      case "SET_SHORTCUTS_OPEN": return { ...state, shortcutsOpen: action.open };
      case "SET_MENU_OPEN": return { ...state, menuOpen: action.open };
      case "SET_RECOMMENDATIONS": return { ...state, recommendations: action.items, recStrategy: action.strategy };
      case "SET_SEARCH":
        return {
          ...state,
          searchQuery: action.query ?? state.searchQuery,
          searchSort: action.sort ?? state.searchSort,
          searchResults: action.results ?? state.searchResults,
          searchMeta: action.meta ?? state.searchMeta,
        };
      case "TOGGLE_RANKING": return { ...state, showRanking: !state.showRanking };
      case "SET_CART": return { ...state, cart: action.cart, location: action.cart?.location || state.location };
      case "SET_CART_OPEN": return { ...state, cartOpen: action.open };
      case "SET_PAYMENT_METHOD": return { ...state, paymentMethod: action.method };
      case "SET_WISHLIST": return { ...state, wishlist: action.productIds };
      case "SET_WISHLIST_OPEN": return { ...state, wishlistOpen: action.open };
      case "TOGGLE_COMPARE": {
        const exists = state.compareIds.includes(action.id);
        let next = exists ? state.compareIds.filter((x) => x !== action.id) : [...state.compareIds, action.id];
        if (next.length > 3) next = next.slice(-3);
        return { ...state, compareIds: next };
      }
      case "CLEAR_COMPARE": return { ...state, compareIds: [], compareOpen: false };
      case "SET_COMPARE_OPEN": return { ...state, compareOpen: action.open };
      case "SET_EXPERIMENT": return { ...state, abVariant: action.variant, memberTier: action.memberTier };
      case "SET_ORDERS": return { ...state, orders: action.orders };
      case "SET_ADMIN": return { ...state, adminData: action.data };
      case "SET_ARCHITECTURE": return { ...state, architecture: action.architecture };
      case "SET_ANALYTICS": return { ...state, analytics: action.analytics };
      case "SET_STORAGE_INSPECTOR": return { ...state, storageInspector: action.storageInspector };
      case "SET_GATEWAY_HEALTH": return { ...state, gatewayHealth: action.data };
      case "LOG_REQUEST": return { ...state, requestLog: [action.entry, ...state.requestLog].slice(0, 16) };
      case "SET_ACTIVE_PRODUCT":
        return { ...state, activeProduct: action.product, activeReviews: action.reviews || { total: 0, distribution: {}, reviews: [] } };
      case "SET_ACTIVE_REVIEWS": return { ...state, activeReviews: action.reviews };
      case "SET_WHEEL":
        return { ...state, wheelAngle: action.angle ?? state.wheelAngle, wheelSpinning: action.spinning ?? state.wheelSpinning, wheelPrize: action.prize !== undefined ? action.prize : state.wheelPrize };
      case "TICK_DEAL": return { ...state, dealSecondsLeft: state.dealSecondsLeft > 0 ? state.dealSecondsLeft - 1 : 4 * 3600 + 21 * 60 + 18 };
      case "ADD_TOAST": return { ...state, toasts: [...state.toasts, action.toast].slice(-4) };
      case "REMOVE_TOAST": return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
      default: return state;
    }
  }

  window.meridianStore = createStore(reducer, initialState);
})();
