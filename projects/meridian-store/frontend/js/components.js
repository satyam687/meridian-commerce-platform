/* Modular UI components for Meridian.in Advanced Commerce Platform */

(function () {
  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function inr(n) {
    return "₹" + Math.round(Number(n || 0)).toLocaleString("en-IN");
  }

  function discountPct(mrp, now) {
    if (!mrp || mrp <= now) return 0;
    return Math.round(((mrp - now) / mrp) * 100);
  }

  function formatTimer(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}h : ${m}m : ${s}s`;
  }

  const LANGS = [
    { code: "en-IN", short: "EN", native: "English", searchPlaceholder: "Search Meridian.in (mobiles, trimmers, toys, earbuds...)", delivering: "Delivering to", updateLoc: "Update location", deals: "Today's Deals & Bestsellers" },
    { code: "hi-IN", short: "HI", native: "हिन्दी", searchPlaceholder: "Meridian.in पर खोजें (मोबाइल, ट्रिमर, खिलौने...)", delivering: "डिलीवरी पता", updateLoc: "लोकेशन बदलें", deals: "आज के बेहतरीन ऑफ़र" },
    { code: "ta-IN", short: "TA", native: "தமிழ்", searchPlaceholder: "Meridian.in-இல் தேடுங்கள்...", delivering: "டெலிவரி இடம்", updateLoc: "இடம் மாற்று", deals: "இன்றைய சலுகைகள்" },
    { code: "te-IN", short: "TE", native: "తెలుగు", searchPlaceholder: "Meridian.in లో వెతకండి...", delivering: "డెలివరీ స్థలం", updateLoc: "స్థలం మార్చండి", deals: "నేటి డీల్స్" },
    { code: "kn-IN", short: "KN", native: "ಕನ್ನಡ", searchPlaceholder: "Meridian.in ನಲ್ಲಿ ಹುಡುಕಿ...", delivering: "ತಲುಪಿಸುವ ಸ್ಥಳ", updateLoc: "ಸ್ಥಳ ಬದಲಾಯಿಸಿ", deals: "ಇಂದಿನ ಆಫರ್‌ಗಳು" },
    { code: "bn-IN", short: "BN", native: "বাংলা", searchPlaceholder: "Meridian.in-এ খুঁজুন...", delivering: "ডেলিভারি ঠিকানা", updateLoc: "ঠিকানা বদলান", deals: "আজকের সেরা ডিল" },
    { code: "mr-IN", short: "MR", native: "मराठी", searchPlaceholder: "Meridian.in वर शोधा...", delivering: "डिलिव्हरी पत्ता", updateLoc: "पत्ता बदला", deals: "आजचे सर्वोत्तम ऑफर्स" },
  ];

  function t(state, key) {
    const found = LANGS.find((l) => l.code === state.language) || LANGS[0];
    return found[key] || LANGS[0][key] || "";
  }

  const ICONS = {
    pin: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    search: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
    cart: `<svg width="32" height="26" viewBox="0 0 36 28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h5l3.5 14h17l3.5-10H9"/><circle cx="13" cy="23" r="2"/><circle cx="25" cy="23" r="2"/></svg>`,
    menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>`,
    close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
    heart: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 000-7.8z"/></svg>`,
    heartFill: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 000-7.8z"/></svg>`,
    sun: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
    moon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>`,
    chevLeft: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>`,
    chevRight: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 18l6-6-6-6"/></svg>`,
  };

  function stars(rating) {
    const full = Math.round(rating);
    return `<span style="color:#ffa41c;letter-spacing:1px;">${"★".repeat(full)}${"☆".repeat(Math.max(0, 5 - full))}</span>`;
  }

  function renderHeader(state) {
    const catList = ["All", ...state.categories.map((c) => c.name)];
    const userLabel = state.authUser
      ? `Hello, ${state.authUser.full_name.split(" ")[0]}`
      : state.memberTier === "prime" ? "Prime Member" : "Hello, sign in";

    const subLinks = [
      { label: "Mobiles", cat: "Mobiles" },
      { label: "Today's Deals", maxPrice: 999 },
      { label: "Coupons", spinHint: true },
      { label: "Electronics", cat: "Electronics" },
      { label: "Audio", cat: "Audio" },
      { label: "Accessories", cat: "Accessories" },
      { label: "Fashion", cat: "Fashion" },
      { label: "Home", cat: "Home" },
      { label: "Soft Toys", cat: "Toys" },
      { label: "Personal Care", cat: "Personal Care" },
      { label: "Admin Console", route: "admin" },
      { label: "Architecture", route: "architecture" },
      { label: "Analytics", route: "analytics" },
    ];

    return `
      <div class="topbar">
        <button class="nav-item-box brand-logo" data-action="nav" data-route="home" aria-label="Meridian.in home">
          <div class="brand-word">meridian<span>.in</span></div>
          <svg class="brand-smile" viewBox="0 0 82 10" fill="none">
            <path d="M4 2 Q40 12 75 2" stroke="#FF9900" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M70 1 L76 2 L73 7" stroke="#FF9900" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>

        <button class="nav-item-box loc-box" data-action="open-location" title="Update delivery location">
          ${ICONS.pin}
          <span class="loc-text">
            <span class="nav-line-1">${esc(t(state, "delivering"))} ${esc(state.location)}</span>
            <span class="nav-line-2">${esc(t(state, "updateLoc"))}</span>
          </span>
        </button>

        <form class="mkt-search" id="header-search-form" role="search">
          <select class="search-cat" id="header-search-cat" aria-label="Search category">
            ${catList.map((c) => `<option value="${esc(c)}" ${state.activeCategory === c ? "selected" : ""}>${esc(c === "All" ? "All Categories" : c)}</option>`).join("")}
            <option value="Under ₹600">Deals under ₹600</option>
            <option value="Under ₹1500">Deals under ₹1,500</option>
          </select>
          <input class="search-input" id="header-search-input" type="search" autocomplete="off" placeholder="${esc(t(state, "searchPlaceholder"))}" value="${esc(state.searchQuery)}" />
          <button class="search-go" type="submit" aria-label="Search">${ICONS.search}</button>
          ${state.suggestOpen && state.searchSuggestions.length ? `
            <div class="search-suggest-panel" role="listbox" aria-label="Search suggestions">
              <div class="suggest-head">Search suggestions · live /api/search</div>
              ${state.searchSuggestions.map((p) => `
                <button type="button" class="suggest-row" data-action="pick-suggestion" data-id="${esc(p.id)}">
                  <span class="suggest-thumb"><img src="${esc(p.image_path)}" alt="" /></span>
                  <span class="suggest-meta">
                    <div class="suggest-name">${esc(p.name)}</div>
                    <div class="suggest-cat">in ${esc(p.category)}</div>
                  </span>
                  <span class="suggest-price">${inr(p.pricing?.final_price ?? p.base_price)}</span>
                </button>
              `).join("")}
            </div>
          ` : ""}
        </form>

        <div class="lang-wrap">
          <button class="nav-item-box" data-action="toggle-lang-menu" aria-expanded="${state.langMenuOpen}" title="Change language">
            <span class="lang-flag"><i></i><i></i><i></i></span>
            <span class="nav-line-2">${esc((state.language || "en-IN").split("-")[0].toUpperCase())} ▾</span>
          </button>
          ${state.langMenuOpen ? `
            <div class="lang-popover" role="menu">
              <div class="suggest-head" style="margin:-10px -10px 6px;border-radius:8px 8px 0 0;">Language · ₹ INR</div>
              ${LANGS.map((l) => `
                <button type="button" class="lang-opt ${state.language === l.code ? "active" : ""}" data-action="set-lang" data-lang="${l.code}">
                  <span>${esc(l.native)}</span>
                  <span class="mono" style="font-size:11px;opacity:0.75;">${esc(l.short)}</span>
                </button>
              `).join("")}
            </div>
          ` : ""}
        </div>

        <button class="nav-item-box" data-action="toggle-theme" title="Toggle Dark/Light theme">
          ${state.theme === "dark" ? ICONS.sun : ICONS.moon}
        </button>

        <button class="nav-item-box" data-action="open-wish" title="Saved Wishlist">
          <span class="loc-text">
            <span class="nav-line-1">Saved</span>
            <span class="nav-line-2">♥ ${state.wishlist.length}</span>
          </span>
        </button>

        <button class="nav-item-box" data-action="open-auth" title="Sign in or manage profile">
          <span class="loc-text">
            <span class="nav-line-1">${esc(userLabel)}</span>
            <span class="nav-line-2">Account &amp; Lists ▾</span>
          </span>
        </button>

        <button class="nav-item-box" data-action="nav" data-route="orders">
          <span class="loc-text">
            <span class="nav-line-1">Returns</span>
            <span class="nav-line-2">&amp; Orders</span>
          </span>
        </button>

        <button class="nav-item-box cart-nav" data-action="open-cart" aria-label="Open cart">
          <span class="cart-icon-wrap">
            ${ICONS.cart}
            <span class="cart-badge-num">${state.cart.item_count || 0}</span>
          </span>
          <span class="nav-line-2">Cart</span>
        </button>
      </div>

      <nav class="subnav" aria-label="Departments">
        <button class="subnav-btn bold" data-action="open-menu">${ICONS.menu} All</button>
        ${subLinks.map((item) => {
          if (item.route) return `<button class="subnav-btn ${state.route === item.route ? "active" : ""}" data-action="nav" data-route="${item.route}">${esc(item.label)}</button>`;
          if (item.cat) return `<button class="subnav-btn" data-action="browse-cat" data-category="${esc(item.cat)}">${esc(item.label)}</button>`;
          if (item.maxPrice) return `<button class="subnav-btn" data-action="browse-price" data-max="${item.maxPrice}">${esc(item.label)}</button>`;
          return `<button class="subnav-btn" data-action="scroll-spin">${esc(item.label)}</button>`;
        }).join("")}
        <button class="subnav-pill" data-action="nav" data-route="architecture" title="Live 5-layer stack telemetry">
          <span class="subnav-dot ${state.apiOnline ? "" : "off"}"></span>
          ${state.apiOnline ? `API ${state.lastLatencyMs ?? 1}ms` : "LOCAL"} · EXP:${esc(state.abVariant)}
        </button>
      </nav>
    `;
  }

  function renderProductCard(product, state, opts = {}) {
    const p = product;
    const priceInfo = p.pricing || { final_price: p.base_price, base_price: p.base_price, signal: "" };
    const off = discountPct(p.compare_at_price, priceInfo.final_price);
    const wished = state.wishlist.includes(p.id);
    const compared = state.compareIds.includes(p.id);

    return `
      <article class="product-card">
        <div class="product-media" data-action="open-product" data-id="${esc(p.id)}">
          <img src="${esc(p.image_path)}" alt="${esc(p.name)}" loading="lazy" />
          ${off >= 10 ? `<span class="discount-chip">-${off}% off</span>` : p.badge ? `<span class="discount-chip" style="background:#007185;">${esc(p.badge)}</span>` : ""}
          <button class="wish-btn ${wished ? "active" : ""}" data-action="toggle-wish" data-id="${esc(p.id)}" aria-label="Wishlist">
            ${wished ? ICONS.heartFill : ICONS.heart}
          </button>
        </div>
        <div class="product-body">
          <h3 class="product-title" data-action="open-product" data-id="${esc(p.id)}">${esc(p.name)}</h3>
          <div class="rating-row">${stars(p.rating)} <span>${Number(p.review_count || 0).toLocaleString("en-IN")}</span></div>
          <button class="compare-chip-btn ${compared ? "active" : ""}" data-action="toggle-compare" data-id="${esc(p.id)}">
            ${compared ? "✓ Comparing" : "+ Compare"}
          </button>
          ${opts.showRecReason && p.rec_meta ? `<div class="rec-tag">★ ${esc(p.rec_meta.reason)}</div>` : ""}
          ${opts.showRanking && p.ranking ? `
            <div class="ranking-box">
              <span>score:${p.ranking.score}</span>
              <span>txt:${p.ranking.text_match}</span>
              <span>qual:${p.ranking.quality_prior}</span>
              <span>dem:${p.ranking.demand_boost}</span>
            </div>
          ` : ""}
          <div class="price-row">
            <span class="price-now"><span class="price-sym">₹</span>${Math.round(priceInfo.final_price).toLocaleString("en-IN")}</span>
            ${p.compare_at_price ? `<span class="price-mrp">M.R.P.: ${inr(p.compare_at_price)}</span>` : ""}
          </div>
          ${priceInfo.final_price < p.base_price ? `<div class="price-save">${esc(priceInfo.signal)}</div>` : ""}
          <div class="delivery-note">${p.stock_qty <= 0 ? `<strong style="color:var(--deal-red);">Out of stock</strong>` : p.stock_qty <= 10 ? `<strong style="color:var(--orange-deep);">Only ${p.stock_qty} left</strong>` : state.memberTier === "prime" || priceInfo.final_price >= 499 ? `<strong>FREE delivery</strong> Tomorrow` : `FREE delivery over ₹499`}</div>
          <div class="card-cta">
            <button class="btn btn-yellow btn-sm" style="flex:1;" data-action="add-cart" data-id="${esc(p.id)}" ${p.stock_qty <= 0 ? "disabled" : ""}>Add to Cart</button>
            <button class="btn btn-outline btn-sm" data-action="open-product" data-id="${esc(p.id)}">Details</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderQuadCard(title, items, linkLabel, linkAttrs) {
    return `
      <div class="quad-card">
        <div class="quad-head">
          <h3 class="quad-title">${esc(title)}</h3>
          <button class="quad-arrow" ${linkAttrs} aria-label="${esc(title)}">›</button>
        </div>
        <div class="quad-tiles">
          ${items.map((item) => `
            <button class="quad-tile" data-action="open-product" data-id="${esc(item.id)}">
              <div class="quad-tile-img"><img src="${esc(item.image_path)}" alt="${esc(item.name)}" loading="lazy" /></div>
              <p class="quad-tile-label">${inr(item.pricing?.final_price ?? item.base_price)} · ${esc(item.category)}</p>
            </button>
          `).join("")}
        </div>
        <button class="quad-link" ${linkAttrs}>${esc(linkLabel)}</button>
      </div>
    `;
  }

  function renderHome(state) {
    const pad4 = (list) => {
      const out = [...list];
      for (const p of state.products) {
        if (out.length >= 4) break;
        if (!out.find((x) => x.id === p.id)) out.push(p);
      }
      return out.slice(0, 4);
    };

    const under600 = state.products.filter((p) => (p.pricing?.final_price ?? p.base_price) <= 650);
    const under1500 = state.products.filter((p) => (p.pricing?.final_price ?? p.base_price) <= 1500);
    const phoneAcc = state.products.filter((p) => ["Accessories", "Mobiles"].includes(p.category));
    const elecAudio = state.products.filter((p) => ["Audio", "Electronics"].includes(p.category));
    const gridProducts = state.activeCategory === "All" ? state.products : state.products.filter((p) => p.category === state.activeCategory);
    const prizeMsg = state.wheelPrize ? `Won ${state.wheelPrize.code} (₹${state.wheelPrize.value} off)` : state.cart.coupon_code ? `Coupon: ${state.cart.coupon_code}` : `Spin & win coupon!`;

    return `
      <section class="hero-carousel-wrap" aria-label="Featured deals carousel">
        <button class="carousel-arrow prev" data-action="scroll-carousel" data-dir="-1" aria-label="Scroll left">${ICONS.chevLeft}</button>
        <button class="carousel-arrow next" data-action="scroll-carousel" data-dir="1" aria-label="Scroll right">${ICONS.chevRight}</button>
        <div class="hero-track" id="hero-carousel-track">
          <button class="promo-card promo-emerald" data-action="browse-price" data-max="600">
            <h2 class="promo-title">Deals<br/>from ₹399</h2>
            <p class="promo-sub">Everyday essentials at real prices</p>
            <div class="promo-badges"><span>Free<br/>Delivery</span><span>Easy<br/>Returns</span></div>
            <div class="promo-art"><img src="assets/promo-deals.svg" alt="Everyday deals from ₹399" /></div>
          </button>
          <button class="promo-card promo-forest" data-action="open-product" data-id="p-mob-01">
            <h2 class="promo-title">Starting ₹14,999*</h2>
            <p class="promo-sub">Battery ka king · 5G</p>
            <div class="promo-brand">NOVA M4 PRO</div>
            <div class="promo-art"><img src="assets/promo-phone.svg" alt="Nova M4 Pro 7000mAh" /></div>
            <div class="promo-footnote">M.R.P. ₹19,999 · 25% off</div>
          </button>
          <button class="promo-card promo-berry" data-action="browse-cat" data-category="Toys">
            <p class="promo-eyebrow">Big hugs, bigger smiles</p>
            <h2 class="promo-title">Starting ₹399<br/>Soft toys</h2>
            <div class="promo-art"><img src="assets/promo-toys.svg" alt="Soft plush toys" /></div>
            <div class="cashback-strip"><span class="cb-mini-card">MERIDIAN<br/>PAY</span><span><strong>Unlimited 5% cashback*</strong><br/>with Meridian Pay Card</span></div>
            <div class="promo-footnote">*T&amp;C apply</div>
          </button>
          <div class="promo-card promo-spin" id="spin-zone-card">
            <h2 class="promo-title">Win up to<br/>₹300 back</h2>
            <span class="spin-zone-badge">SPIN ZONE</span>
            <div class="wheel-stage">
              <div class="wheel-pointer"></div>
              <div class="wheel-disc" id="spin-wheel-disc" style="transform:rotate(${state.wheelAngle}deg);" data-action="spin-wheel">
                <div class="wheel-hub">${state.wheelSpinning ? "..." : "SPIN"}</div>
              </div>
              <div class="spin-cta-row">
                <span style="font-size:11.5px;font-weight:700;color:#111827;background:rgba(255,255,255,0.9);padding:3px 8px;border-radius:999px;">${esc(prizeMsg)}</span>
                <button class="spin-btn" data-action="spin-wheel" ${state.wheelSpinning ? "disabled" : ""}>${state.wheelSpinning ? "Spinning" : "Spin Now"}</button>
              </div>
            </div>
          </div>
          <button class="promo-card promo-crimson" data-action="open-product" data-id="p-trm-03">
            <h2 class="promo-title">Starting ₹999</h2>
            <p class="promo-sub">Precision trimmers</p>
            <div class="promo-brand">TRIMX PRO</div>
            <div class="promo-art"><img src="assets/promo-trimmer.svg" alt="TrimX Pro trimmer" /></div>
            <div class="cashback-strip"><span class="cb-mini-card">MERIDIAN<br/>PAY</span><span><strong>Unlimited 5% cashback*</strong><br/>with Meridian Pay Card</span></div>
            <div class="promo-footnote">M.R.P. ₹1,699 · 41% off</div>
          </button>
          <button class="promo-card promo-indigo" data-action="browse-cat" data-category="Audio">
            <p class="promo-eyebrow">Studio sound &amp; desk</p>
            <h2 class="promo-title">Audio from<br/>₹1,299</h2>
            <div class="promo-art"><img src="assets/headphones.svg" alt="Studio wireless ANC headphones" /></div>
            <div class="promo-footnote">Free delivery · Instant savings</div>
          </button>
        </div>
      </section>

      <div class="wrap">
        <section class="quad-grid">
          ${renderQuadCard("Everyday picks under ₹600", pad4(under600), "See deals under ₹600", `data-action="browse-price" data-max="600"`)}
          ${renderQuadCard("Tech & grooming under ₹1,500", pad4(under1500), "Explore under ₹1,500", `data-action="browse-price" data-max="1500"`)}
          ${renderQuadCard("Mobiles & fast charging", pad4(phoneAcc), "Shop mobiles & accessories", `data-action="browse-cat" data-category="Accessories"`)}
          ${renderQuadCard("Audio, desk & storage", pad4(elecAudio), "Shop electronics", `data-action="browse-cat" data-category="Electronics"`)}
        </section>

        ${state.recentViews.length ? `
          <section class="section-card">
            <div class="section-header" style="margin-bottom:10px;">
              <div>
                <h2 class="section-title" style="font-size:18px;">Keep shopping for · Recently Viewed</h2>
                <p class="section-sub">Synced from DynamoDB KV session history</p>
              </div>
            </div>
            <div class="mini-shelf">
              ${state.recentViews.map((rv) => `
                <button class="mini-card" data-action="open-product" data-id="${esc(rv.id)}">
                  <img src="${esc(rv.image_path)}" alt="${esc(rv.name)}" />
                  <div class="mini-card-title">${esc(rv.name)}</div>
                  <strong style="font-size:13.5px;">${inr(rv.pricing?.final_price ?? rv.base_price)}</strong>
                </button>
              `).join("")}
            </div>
          </section>
        ` : ""}

        ${state.recommendations.length ? `
          <section class="section-card">
            <div class="section-header">
              <div>
                <h2 class="section-title">Recommended for you</h2>
                <p class="section-sub">Live <span class="mono">/api/recommendations</span> · A/B Variant <strong>${esc(state.abVariant)}</strong> (${esc(state.recStrategy)})</p>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <span class="deal-timer" id="deal-timer-pill">Ends in ${formatTimer(state.dealSecondsLeft)}</span>
                <button class="btn btn-outline btn-sm" data-action="switch-variant" data-variant="${state.abVariant === "A" ? "B" : "A"}">Try Variant ${state.abVariant === "A" ? "B" : "A"}</button>
              </div>
            </div>
            <div class="product-grid">
              ${state.recommendations.map((p) => renderProductCard(p, state, { showRecReason: true })).join("")}
            </div>
          </section>
        ` : ""}

        <section class="section-card">
          <div class="section-header">
            <div>
              <h2 class="section-title">${esc(t(state, "deals"))}</h2>
              <p class="section-sub">${gridProducts.length} products · Dynamic pricing &amp; instant compare tray</p>
            </div>
            <div class="filter-pills">
              <button class="pill-btn ${state.activeCategory === "All" ? "active" : ""}" data-action="set-category" data-category="All">All</button>
              ${state.categories.map((c) => `
                <button class="pill-btn ${state.activeCategory === c.name ? "active" : ""}" data-action="set-category" data-category="${esc(c.name)}">${esc(c.name)} (${c.count})</button>
              `).join("")}
            </div>
          </div>
          <div class="product-grid">
            ${gridProducts.map((p) => renderProductCard(p, state)).join("")}
          </div>
        </section>
      </div>
    `;
  }

  function renderCatalog(state) {
    return `
      <div class="wrap" style="padding-top:16px;">
        <div class="catalog-layout">
          <aside class="facet-sidebar" aria-label="Filters">
            <div class="facet-group">
              <h4 class="facet-title">Department</h4>
              ${["All", ...state.categories.map((c) => c.name)].map((c) => `
                <div class="facet-item ${state.activeCategory === c ? "active" : ""}" data-action="browse-cat" data-category="${esc(c)}">${esc(c)}</div>
              `).join("")}
            </div>
            <div class="facet-group">
              <h4 class="facet-title">Price</h4>
              ${[
                ["Any price", null, null],
                ["Under ₹600", null, 600],
                ["₹600 – ₹1,500", 600, 1500],
                ["₹1,500 – ₹5,000", 1500, 5000],
                ["Over ₹5,000", 5000, null],
              ].map(([label, mn, mx]) => `
                <div class="facet-item ${state.minPrice === mn && state.maxPrice === mx ? "active" : ""}" data-action="set-price-facet" data-min="${mn ?? ""}" data-max="${mx ?? ""}">${label}</div>
              `).join("")}
            </div>
            <div class="facet-group">
              <h4 class="facet-title">Customer Review</h4>
              ${[
                ["All ratings", null],
                ["4.8★ & Up", 4.8],
                ["4.6★ & Up", 4.6],
                ["4.5★ & Up", 4.5],
              ].map(([label, r]) => `
                <div class="facet-item ${state.minRating === r ? "active" : ""}" data-action="set-rating-facet" data-rating="${r ?? ""}">${label}</div>
              `).join("")}
            </div>
            <div class="facet-group">
              <label style="font-size:12.5px;display:flex;align-items:center;gap:7px;cursor:pointer;">
                <input type="checkbox" data-action="toggle-instock" ${state.inStockOnly ? "checked" : ""} /> In Stock Only
              </label>
            </div>
            <button class="btn btn-outline btn-sm" style="width:100%;" data-action="clear-search">Reset All Filters</button>
          </aside>

          <div class="section-card" style="margin-top:0;">
            <div class="section-header">
              <div>
                <h1 class="section-title">Search Results ${state.searchQuery ? `for "${esc(state.searchQuery)}"` : ""}</h1>
                <p class="section-sub">Decoupled <span class="mono">/api/search</span> · ${state.searchMeta.total} items · ${state.searchMeta.latency_ms}ms</p>
              </div>
              <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
                <label style="font-size:12.5px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                  <input type="checkbox" data-action="toggle-ranking" ${state.showRanking ? "checked" : ""} /> Score breakdown
                </label>
                <select id="catalog-sort-select" class="select" style="width:auto;min-width:170px;">
                  <option value="relevance" ${state.searchSort === "relevance" ? "selected" : ""}>Sort: Relevance</option>
                  <option value="price_asc" ${state.searchSort === "price_asc" ? "selected" : ""}>Price: Low to High</option>
                  <option value="price_desc" ${state.searchSort === "price_desc" ? "selected" : ""}>Price: High to Low</option>
                  <option value="rating" ${state.searchSort === "rating" ? "selected" : ""}>Top Rated</option>
                </select>
              </div>
            </div>
            ${state.searchResults.length ? `
              <div class="product-grid">
                ${state.searchResults.map((p) => renderProductCard(p, state, { showRanking: state.showRanking })).join("")}
              </div>
            ` : `
              <div class="empty-state">
                <p style="font-size:15px;font-weight:700;color:var(--ink);margin:0 0 6px;">No products match these filters</p>
                <button class="btn btn-yellow btn-sm" data-action="clear-search">Clear filters</button>
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function renderAdmin(state) {
    const ad = state.adminData;
    if (!ad) {
      return `<div class="wrap" style="padding-top:16px;"><div class="section-card"><div class="empty-state">Loading Admin Inventory Console...</div></div></div>`;
    }
    return `
      <div class="wrap" style="padding-top:16px;">
        <div class="section-header">
          <div>
            <h1 class="section-title">Seller &amp; Inventory Admin Console</h1>
            <p class="section-sub">Live CRUD synced to SQLite (MySQL schema) — automatically invalidates origin &amp; Node.js edge caches.</p>
          </div>
          <button class="btn btn-outline btn-sm" data-action="refresh-admin">Refresh Inventory</button>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">Active SKUs</div><div class="kpi-value">${ad.total_skus}</div><div class="kpi-note">Live catalog</div></div>
          <div class="kpi-card"><div class="kpi-label">Stock Units</div><div class="kpi-value">${ad.total_stock_units}</div><div class="kpi-note">Across all warehouses</div></div>
          <div class="kpi-card"><div class="kpi-label">Low Stock Alerts</div><div class="kpi-value" style="color:${ad.low_stock_count ? "var(--deal-red)" : "var(--emerald)"};">${ad.low_stock_count}</div><div class="kpi-note">≤ 15 units remaining</div></div>
          <div class="kpi-card"><div class="kpi-label">Gross Revenue</div><div class="kpi-value">${inr(ad.gross_revenue)}</div><div class="kpi-note">${ad.total_orders} total orders</div></div>
        </div>

        <div class="section-card">
          <h3 class="section-title" style="font-size:17px;margin-bottom:12px;">+ Add New Product SKU</h3>
          <form id="admin-add-form" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;align-items:end;">
            <div style="grid-column:span 2;"><label class="form-label">Product Name</label><input class="input" name="name" required placeholder="e.g., Smart Fitness Band Pro" /></div>
            <div><label class="form-label">Category</label>
              <select class="select" name="category">
                <option>Mobiles</option><option>Audio</option><option>Electronics</option><option>Accessories</option><option>Home</option><option>Fashion</option><option>Toys</option><option>Personal Care</option>
              </select>
            </div>
            <div><label class="form-label">Price (₹)</label><input class="input" name="base_price" type="number" min="1" required value="599" /></div>
            <div><label class="form-label">Stock Qty</label><input class="input" name="stock_qty" type="number" min="0" required value="30" /></div>
            <div><button class="btn btn-yellow" style="width:100%;" type="submit">Add SKU</button></div>
          </form>
        </div>

        <div class="section-card">
          <h3 class="section-title" style="font-size:17px;margin-bottom:12px;">Inventory Management</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Price (₹)</th><th>Stock</th><th>Actions</th></tr></thead>
              <tbody>
                ${ad.products.map((p) => `
                  <tr>
                    <td class="mono">${esc(p.sku)}</td>
                    <td><strong>${esc(p.name)}</strong></td>
                    <td>${esc(p.category)}</td>
                    <td><input class="inline-num" type="number" min="1" value="${Math.round(p.base_price)}" id="adm-price-${esc(p.id)}" /></td>
                    <td>
                      <input class="inline-num" type="number" min="0" value="${p.stock_qty}" id="adm-stock-${esc(p.id)}" />
                      ${p.stock_qty <= 15 ? `<span class="badge badge-amber" style="margin-left:4px;">Low</span>` : ""}
                    </td>
                    <td style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button class="btn btn-yellow btn-sm" data-action="admin-save" data-id="${esc(p.id)}">Save</button>
                      <button class="btn btn-outline btn-sm" data-action="admin-restock" data-id="${esc(p.id)}" data-cur="${p.stock_qty}">+25</button>
                      <button class="btn btn-outline btn-sm" style="color:var(--deal-red);" data-action="admin-del" data-id="${esc(p.id)}">Del</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function renderSparkline(samples) {
    if (!samples || samples.length < 2) return `<div style="color:var(--ink-muted);font-size:12px;padding:30px;text-align:center;">Collecting latency samples...</div>`;
    const max = Math.max(...samples, 5);
    const w = 520, h = 88;
    const pts = samples.map((v, i) => `${Math.round((i / (samples.length - 1)) * w)},${Math.round(h - (v / max) * (h - 14) - 6)}`).join(" ");
    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:100%;" preserveAspectRatio="none">
        <polyline fill="none" stroke="#007185" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${pts}" />
      </svg>
    `;
  }

  function renderArchitecture(state) {
    const bp = state.architecture?.blueprint || window.MERIDIAN_SEED.blueprint;
    const storage = state.storageInspector || state.architecture?.storage;
    const metrics = state.architecture?.metrics;
    const gw = state.gatewayHealth;

    return `
      <div class="wrap" style="padding-top:16px;">
        <div class="section-card" style="margin-top:0;">
          <div class="section-header">
            <div>
              <h1 class="section-title">5-Layer Architecture &amp; Live Edge Telemetry</h1>
              <p class="section-sub">Gzip compression, sliding-window rate limiter, PBKDF2 auth, polyglot persistence, and real-time analytics.</p>
            </div>
            <button class="btn btn-outline btn-sm" data-action="refresh-arch">Refresh Telemetry</button>
          </div>

          <div class="arch-flow">
            <div class="flow-node hl">Client UI<span>HTML5 / CSS3 / Redux Store</span></div><span>→</span>
            <div class="flow-node">Edge / Gateway<span>Gzip · Rate Limit · HTTP/3</span></div><span>→</span>
            <div class="flow-node hl">Core Services<span>Python REST + PBKDF2 Auth</span></div><span>→</span>
            <div class="flow-node">Polyglot Storage<span>SQL · KV · S3 · Warehouse</span></div><span>→</span>
            <div class="flow-node">AI &amp; Analytics<span>Faceted Search · Recs · A/B</span></div>
          </div>

          ${gw ? `
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-label">Gateway Requests</div><div class="kpi-value">${gw.requests}</div><div class="kpi-note">Rate limit: ${esc(gw.rate_limit)}</div></div>
              <div class="kpi-card"><div class="kpi-label">Gzip Responses</div><div class="kpi-value">${gw.compressedResponses}</div><div class="kpi-note">${Math.round((gw.bytesSaved || 0) / 1024)} KB saved</div></div>
              <div class="kpi-card"><div class="kpi-label">Edge Cache Hits</div><div class="kpi-value">${gw.cacheHits}</div><div class="kpi-note">${gw.cacheEntries || 0} active entries</div></div>
              <div class="kpi-card"><div class="kpi-label">Rate-Limited (429)</div><div class="kpi-value">${gw.rateLimited}</div><div class="kpi-note">Security headers active</div></div>
            </div>
          ` : ""}

          <div class="control-row" style="margin-bottom:16px;">
            <div><strong style="font-size:13.5px;">Live Session Controls (DynamoDB KV)</strong></div>
            <div class="seg-group">
              <button class="seg-btn ${state.abVariant === "A" ? "active" : ""}" data-action="switch-variant" data-variant="A">Variant A</button>
              <button class="seg-btn ${state.abVariant === "B" ? "active" : ""}" data-action="switch-variant" data-variant="B">Variant B</button>
            </div>
            <div class="seg-group">
              <button class="seg-btn ${state.memberTier === "standard" ? "active" : ""}" data-action="switch-tier" data-tier="standard">Standard</button>
              <button class="seg-btn ${state.memberTier === "prime" ? "active" : ""}" data-action="switch-tier" data-tier="prime">Prime (-5%)</button>
            </div>
          </div>

          <div class="layer-grid">
            ${bp.layers.map((l, i) => `
              <div class="layer-card">
                <div><span class="badge badge-accent">Layer 0${i + 1}</span><h3 style="margin:6px 0;">${esc(l.layer)}</h3><div class="chip-row">${(l.endpoints || []).map((ep) => `<span class="code-chip">${esc(ep)}</span>`).join("")}</div></div>
                <div><div class="layer-col-label">Production Target</div><p style="margin:0 0 6px;font-size:13px;"><strong>${esc(l.technologies)}</strong></p><p style="margin:0;font-size:12.5px;color:var(--ink-muted);">${esc(l.notes)}</p></div>
                <div><div class="layer-col-label">Live Local Implementation</div><p style="margin:0;font-size:13px;color:var(--ink-secondary);">${esc(l.localImplementation)}</p><div class="chip-row">${(l.liveFiles || []).map((f) => `<span class="code-chip">${esc(f)}</span>`).join("")}</div></div>
              </div>
            `).join("")}
          </div>
        </div>

        ${storage ? `
          <div class="section-card">
            <h2 class="section-title" style="margin-bottom:14px;">Live Storage Inspector</h2>
            <div class="storage-grid">
              <div class="storage-card"><span class="badge badge-neutral">${esc(storage.relational.cloud_equivalent)}</span><h4 style="margin:6px 0 8px;">Relational DB</h4><div class="kv-line"><span>Products</span><strong>${storage.relational.products_count}</strong></div><div class="kv-line"><span>Orders</span><strong>${storage.relational.orders_count}</strong></div><div class="kv-line"><span>Revenue</span><strong>${inr(storage.relational.gross_revenue)}</strong></div></div>
              <div class="storage-card"><span class="badge badge-neutral">${esc(storage.dynamodb.cloud_equivalent)}</span><h4 style="margin:6px 0 8px;">Key-Value Store</h4><div class="kv-line"><span>Sessions</span><strong>${storage.dynamodb.active_sessions}</strong></div><div class="kv-line"><span>Carts</span><strong>${storage.dynamodb.active_carts}</strong></div><div class="kv-line"><span>Wishlists</span><strong>${storage.dynamodb.wishlist_records}</strong></div></div>
              <div class="storage-card"><span class="badge badge-neutral">${esc(storage.s3.cloud_equivalent)}</span><h4 style="margin:6px 0 8px;">Object Bucket</h4><div class="kv-line"><span>Objects</span><strong>${storage.s3.objects_count}</strong></div><div class="kv-line"><span>Receipts</span><strong>${storage.s3.receipts_count}</strong></div><div class="kv-line"><span>Size</span><strong>${storage.s3.total_size_kb} KB</strong></div></div>
              <div class="storage-card"><span class="badge badge-neutral">${esc(storage.redshift.cloud_equivalent)}</span><h4 style="margin:6px 0 8px;">Warehouse</h4><div class="kv-line"><span>Events</span><strong>${storage.redshift.total_events}</strong></div><div class="kv-line"><span>Avg Lat</span><strong>${metrics ? metrics.avg_latency_ms + "ms" : "—"}</strong></div><div class="kv-line"><span>Cache Hit</span><strong>${metrics ? metrics.edge_cache_hit_rate + "%" : "—"}</strong></div></div>
            </div>
          </div>
        ` : ""}

        <div class="section-card">
          <h2 class="section-title" style="margin-bottom:10px;">Live Request Telemetry (with Rate-Limit Quota)</h2>
          <div class="table-wrap">
            <table class="data-table mono">
              <thead><tr><th>Time</th><th>Method</th><th>Endpoint</th><th>Status</th><th>Cache</th><th>RL Left</th><th>Latency</th></tr></thead>
              <tbody>
                ${state.requestLog.map((r) => `
                  <tr><td>${esc(r.time)}</td><td><strong>${esc(r.method)}</strong></td><td>${esc(r.path)}</td><td><span class="badge ${r.status < 400 ? "badge-emerald" : "badge-amber"}">${r.status}</span></td><td>${esc(r.cache)}</td><td>${esc(r.rl)}</td><td>${r.latencyMs}ms</td></tr>
                `).join("") || `<tr><td colspan="7" style="text-align:center;">No requests yet</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function renderAnalytics(state) {
    const a = state.analytics;
    if (!a) return `<div class="wrap" style="padding-top:16px;"><div class="section-card"><div class="empty-state">Loading analytics warehouse...</div></div></div>`;
    const f = a.funnel;
    const maxF = Math.max(f.page_views, f.searches, f.product_views, f.add_to_cart, f.purchases, 1);
    const abA = a.ab_results?.A || {};
    const abB = a.ab_results?.B || {};
    const m = a.metrics || {};

    return `
      <div class="wrap" style="padding-top:16px;">
        <div class="section-header">
          <div><h1 class="section-title">Analytics &amp; CloudWatch Latency Dashboard</h1><p class="section-sub">Real-time aggregation over <span class="mono">redshift_events.jsonl</span></p></div>
          <button class="btn btn-outline btn-sm" data-action="refresh-analytics">Refresh</button>
        </div>
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">Warehouse Events</div><div class="kpi-value">${a.total_events}</div><div class="kpi-note">Live event stream</div></div>
          <div class="kpi-card"><div class="kpi-label">Avg API Latency</div><div class="kpi-value">${m.avg_latency_ms ?? 0}ms</div><div class="kpi-note">P95: ${m.p95_latency_ms ?? 0}ms</div></div>
          <div class="kpi-card"><div class="kpi-label">Edge Cache Hit</div><div class="kpi-value">${m.edge_cache_hit_rate ?? 0}%</div><div class="kpi-note">${m.requests_total ?? 0} requests</div></div>
          <div class="kpi-card"><div class="kpi-label">Variant B Conv %</div><div class="kpi-value">${abB.conversion_rate ?? 0}%</div><div class="kpi-note">vs A: ${abA.conversion_rate ?? 0}%</div></div>
        </div>
        <div class="section-card">
          <h3 class="section-title" style="font-size:16px;margin-bottom:8px;">Origin Latency Sparkline (last 20 requests)</h3>
          <div class="sparkline-box">${renderSparkline(m.recent_latencies_ms || [])}</div>
        </div>
        <div class="two-col" style="margin-top:14px;">
          <div class="section-card" style="margin-top:0;">
            <h3 class="section-title" style="font-size:17px;margin-bottom:14px;">Conversion Funnel</h3>
            <div class="bar-list">
              ${[["Page Views", f.page_views, ""], ["Searches", f.searches, ""], ["Product Views", f.product_views, ""], ["Add to Cart", f.add_to_cart, "amber"], ["Purchases", f.purchases, "emerald"]].map(([lbl, val, cls]) => `
                <div><div class="bar-label-line"><span>${lbl}</span><strong>${val}</strong></div><div class="bar-track"><div class="bar-fill ${cls}" style="width:${Math.max(4, Math.round((val / maxF) * 100))}%"></div></div></div>
              `).join("")}
            </div>
          </div>
          <div class="section-card" style="margin-top:0;">
            <h3 class="section-title" style="font-size:17px;margin-bottom:14px;">A/B Test Performance</h3>
            <table class="data-table">
              <thead><tr><th>Variant</th><th>Sessions</th><th>ATC %</th><th>Conv %</th><th>Revenue</th></tr></thead>
              <tbody>
                <tr><td><strong>A · Editorial</strong></td><td>${abA.sessions ?? 0}</td><td>${abA.add_to_cart_rate ?? 0}%</td><td>${abA.conversion_rate ?? 0}%</td><td>${inr(abA.revenue)}</td></tr>
                <tr><td><strong>B · Velocity</strong></td><td>${abB.sessions ?? 0}</td><td>${abB.add_to_cart_rate ?? 0}%</td><td><span class="badge badge-emerald">${abB.conversion_rate ?? 0}%</span></td><td>${inr(abB.revenue)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  const ORDER_STAGES = [
    ["CONFIRMED", "Confirmed"],
    ["PACKED", "Packed"],
    ["SHIPPED", "Shipped"],
    ["OUT_FOR_DELIVERY", "Out for Delivery"],
    ["DELIVERED", "Delivered"],
  ];

  function renderOrders(state) {
    return `
      <div class="wrap" style="padding-top:16px;">
        <div class="section-card" style="margin-top:0;">
          <div class="section-header">
            <div>
              <h1 class="section-title">Your Orders, Live Tracking &amp; GST Invoices</h1>
              <p class="section-sub">Click "Advance Tracking" to simulate live courier fulfillment updates persisted in SQLite.</p>
            </div>
            <button class="btn btn-outline btn-sm" data-action="print-invoice">Print Invoice</button>
          </div>
          ${state.orders.length ? state.orders.map((o) => {
            const idx = Math.max(0, ORDER_STAGES.findIndex((s) => s[0] === o.status));
            const receiptFile = (o.s3_receipt_key || "").split("/").pop();
            return `
              <div class="order-card">
                <div class="order-head">
                  <div>
                    <strong class="mono">${esc(o.id)}</strong>
                    <div style="font-size:12px;color:var(--ink-muted);">${esc(o.created_at)} · ${esc(o.customer_name)} · ${esc(o.shipping_city)} · Paid via <strong>${esc(o.payment_method || "UPI")}</strong></div>
                  </div>
                  <div style="text-align:right;">
                    <span class="badge badge-emerald">${esc(o.status)}</span>
                    <div style="font-size:18px;font-weight:800;margin-top:4px;">${inr(o.total_amount)}</div>
                  </div>
                </div>
                <div class="track-stepper">
                  ${ORDER_STAGES.map(([code, lbl], i) => `
                    <div class="track-step ${i < idx ? "done" : i === idx ? "current" : ""}">
                      <div class="track-dot">${i < idx ? "✓" : i + 1}</div>
                      <div class="track-label">${lbl}</div>
                    </div>
                  `).join("")}
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr></thead>
                    <tbody>${(o.items || []).map((i) => `<tr><td>${esc(i.product_name || i.name)}</td><td>${i.quantity}</td><td>${inr(i.unit_price)}</td><td>${inr(i.line_total)}</td></tr>`).join("")}</tbody>
                  </table>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px;">
                  <span class="mono" style="font-size:11px;color:var(--ink-muted);">S3: ${esc(o.s3_receipt_key || "—")}</span>
                  <div style="display:flex;gap:8px;">
                    ${idx < ORDER_STAGES.length - 1 ? `<button class="btn btn-yellow btn-sm" data-action="advance-order" data-id="${esc(o.id)}">Advance Tracking →</button>` : ""}
                    ${receiptFile && receiptFile.endsWith(".json") ? `<button class="btn btn-outline btn-sm" data-action="download-receipt" data-file="${esc(receiptFile)}">Download S3 JSON</button>` : ""}
                  </div>
                </div>
              </div>
            `;
          }).join("") : `
            <div class="empty-state">
              <p style="font-size:15px;font-weight:700;color:var(--ink);margin:0 0 6px;">No orders yet</p>
              <button class="btn btn-yellow btn-sm" data-action="nav" data-route="home">Shop Deals</button>
            </div>
          `}
        </div>
      </div>
    `;
  }

  function renderCartDrawer(state) {
    const c = state.cart;
    const defName = state.authUser?.full_name || "Satya Verma";
    const defEmail = state.authUser?.email || "satya@meridian.in";
    return `
      <div class="drawer-header">
        <div><strong style="font-size:16px;">Shopping Cart (${c.item_count || 0})</strong><div style="font-size:11.5px;color:#d1d5db;">${esc(state.location)} · ${esc(state.memberTier.toUpperCase())}</div></div>
        <button class="icon-btn" data-action="close-cart">${ICONS.close}</button>
      </div>
      <div class="drawer-body">
        <form id="coupon-form" style="display:flex;gap:6px;">
          <input class="input" id="coupon-input" placeholder="Coupon (try WELCOME100, FEST200)" value="${esc(c.coupon_code || "")}" style="height:34px;font-size:12.5px;" />
          <button class="btn btn-outline btn-sm" type="submit">Apply</button>
        </form>
        ${c.coupon_code ? `<div style="background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:6px 10px;border-radius:6px;font-size:12px;font-weight:600;">Coupon <strong>${esc(c.coupon_code)}</strong> applied (−${inr(c.coupon_discount)})</div>` : ""}

        ${c.items.length ? `
          ${c.items.map((item) => `
            <div class="cart-item">
              <div class="cart-thumb"><img src="${esc(item.image_path)}" alt="${esc(item.name)}" /></div>
              <div>
                <div style="display:flex;justify-content:space-between;gap:8px;"><strong style="font-size:13px;">${esc(item.name)}</strong><strong>${inr(item.line_total)}</strong></div>
                <div style="font-size:11.5px;color:var(--emerald);margin:2px 0 8px;">${inr(item.unit_price)} each</div>
                <div style="display:flex;align-items:center;justify-content:space-between;">
                  <div class="qty-control"><button data-action="qty-cart" data-id="${esc(item.product_id)}" data-qty="${item.quantity - 1}">−</button><span>${item.quantity}</span><button data-action="qty-cart" data-id="${esc(item.product_id)}" data-qty="${item.quantity + 1}">+</button></div>
                  <button style="border:0;background:transparent;font-size:12px;color:var(--link-teal);" data-action="qty-cart" data-id="${esc(item.product_id)}" data-qty="0">Delete</button>
                </div>
              </div>
            </div>
          `).join("")}

          <form id="checkout-form" class="form-grid">
            <div style="font-size:13px;font-weight:800;">Payment Method</div>
            <div class="pay-methods">
              ${[["UPI", "UPI / GPay"], ["CARD", "Meridian Card"], ["COD", "Cash on Delivery"]].map(([code, lbl]) => `
                <button type="button" class="pay-opt ${state.paymentMethod === code ? "active" : ""}" data-action="set-payment" data-method="${code}">${lbl}</button>
              `).join("")}
            </div>
            <div><label class="form-label">Full name</label><input class="input" name="customer_name" required value="${esc(defName)}" /></div>
            <div><label class="form-label">Email</label><input class="input" name="customer_email" type="email" required value="${esc(defEmail)}" /></div>
            <div><label class="form-label">Delivery PIN / City</label><input class="input" name="shipping_city" required value="${esc(state.location)}" /></div>
          </form>
        ` : `<div class="empty-state" style="border:0;background:transparent;padding:42px 8px;"><p style="font-weight:700;color:var(--ink);">Your cart is empty</p><button class="btn btn-yellow btn-sm" data-action="close-cart">Explore Deals</button></div>`}
      </div>
      ${c.items.length ? `
        <div class="drawer-footer">
          <div class="kv-line"><span>Subtotal</span><strong>${inr(c.subtotal)}</strong></div>
          ${c.savings > 0 ? `<div class="kv-line"><span>Savings</span><strong style="color:var(--emerald);">−${inr(c.savings)}</strong></div>` : ""}
          <div class="kv-line"><span>Delivery</span><strong>${c.shipping_fee === 0 ? "FREE" : inr(c.shipping_fee)}</strong></div>
          <div class="kv-line" style="font-size:16px;padding-top:6px;margin-bottom:10px;"><span>Order Total</span><strong>${inr(c.total)}</strong></div>
          <button class="btn btn-orange" style="width:100%;" data-action="submit-order">Place Order (${esc(state.paymentMethod)})</button>
        </div>
      ` : ""}
    `;
  }

  function renderWishlistDrawer(state) {
    const saved = state.products.filter((p) => state.wishlist.includes(p.id));
    return `
      <div class="drawer-header">
        <strong style="font-size:16px;">Saved Wishlist (${saved.length})</strong>
        <button class="icon-btn" data-action="close-wish">${ICONS.close}</button>
      </div>
      <div class="drawer-body">
        ${saved.length ? saved.map((p) => `
          <div class="cart-item">
            <div class="cart-thumb"><img src="${esc(p.image_path)}" alt="${esc(p.name)}" /></div>
            <div>
              <strong style="font-size:13px;">${esc(p.name)}</strong>
              <div style="font-weight:700;margin:4px 0 8px;">${inr(p.pricing?.final_price ?? p.base_price)}</div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-yellow btn-sm" data-action="add-cart" data-id="${esc(p.id)}">Move to Cart</button>
                <button class="btn btn-outline btn-sm" data-action="toggle-wish" data-id="${esc(p.id)}">Remove</button>
              </div>
            </div>
          </div>
        `).join("") : `<div class="empty-state" style="border:0;background:transparent;"><p>Tap ♥ on any product to save it here.</p></div>`}
      </div>
    `;
  }

  function renderProductModal(state) {
    const p = state.activeProduct;
    if (!p) return "";
    const pricing = p.pricing || { final_price: p.base_price, signal: "Best Marketplace Price" };
    const off = discountPct(p.compare_at_price, pricing.final_price);
    const rv = state.activeReviews || { total: 0, distribution: {}, reviews: [] };
    const dist = rv.distribution || {};
    const maxDist = Math.max(1, ...Object.values(dist).map(Number));

    return `
      <button class="icon-btn modal-close" data-action="close-modal">${ICONS.close}</button>
      <div class="modal-grid">
        <div class="modal-img"><img src="${esc(p.image_path)}" alt="${esc(p.name)}" /></div>
        <div>
          <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;">
            <span class="badge badge-neutral">${esc(p.category)}</span>
            ${off >= 10 ? `<span class="badge" style="background:var(--deal-red);color:#fff;">-${off}% Off</span>` : ""}
            <span class="mono" style="font-size:11px;color:var(--ink-muted);margin-left:auto;">${esc(p.sku)}</span>
          </div>
          <h2 style="margin:0 0 6px;font-size:21px;">${esc(p.name)}</h2>
          <div class="rating-row" style="font-size:13px;">${stars(p.rating)} <strong>${p.rating.toFixed(1)}</strong> (${Number(p.review_count || 0).toLocaleString("en-IN")} ratings)</div>
          <p style="margin:10px 0;font-size:13.5px;color:var(--ink-secondary);">${esc(p.summary)}</p>
          <div class="price-row" style="margin-bottom:4px;">
            <span class="price-now" style="font-size:26px;"><span class="price-sym">₹</span>${Math.round(pricing.final_price).toLocaleString("en-IN")}</span>
            ${p.compare_at_price ? `<span class="price-mrp">M.R.P.: ${inr(p.compare_at_price)}</span>` : ""}
          </div>
          <div style="font-size:12px;color:var(--emerald);font-weight:600;margin-bottom:8px;">${esc(pricing.signal)} · Inclusive of GST</div>
          <div class="spec-list">
            ${Object.entries(p.specs || {}).map(([k, v]) => `<div class="kv-line"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join("")}
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button class="btn btn-yellow" style="flex:1;" data-action="add-cart" data-id="${esc(p.id)}">Add to Cart</button>
            <button class="btn btn-orange" style="flex:1;" data-action="buy-now" data-id="${esc(p.id)}">Buy Now</button>
          </div>
        </div>
      </div>

      <div class="reviews-section">
        <div>
          <h3 style="margin:0 0 8px;font-size:16px;">Customer Reviews</h3>
          <div style="font-size:28px;font-weight:800;margin-bottom:8px;">${p.rating.toFixed(1)} <span style="font-size:14px;color:var(--ink-muted);font-weight:500;">/ 5</span></div>
          ${[5, 4, 3, 2, 1].map((s) => `
            <div class="hist-row">
              <span>${s}★</span>
              <div class="bar-track"><div class="bar-fill amber" style="width:${Math.round(((dist[String(s)] || 0) / maxDist) * 100)}%;"></div></div>
              <span>${dist[String(s)] || 0}</span>
            </div>
          `).join("")}
          <form id="review-form" class="form-grid" style="margin-top:14px;" data-pid="${esc(p.id)}">
            <strong style="font-size:13px;">Write a review</strong>
            <select class="select" name="rating" style="height:34px;">
              <option value="5">5 Stars — Loved it</option>
              <option value="4">4 Stars — Good</option>
              <option value="3">3 Stars — Okay</option>
              <option value="2">2 Stars — Fair</option>
              <option value="1">1 Star — Poor</option>
            </select>
            <input class="input" name="title" placeholder="Headline" required style="height:34px;" />
            <input class="input" name="comment" placeholder="Share your experience..." required style="height:34px;" />
            <button class="btn btn-dark btn-sm" type="submit">Submit Review</button>
          </form>
        </div>
        <div>
          <h4 style="margin:0 0 8px;font-size:14px;">Recent verified reviews (${rv.total})</h4>
          ${(rv.reviews || []).length ? rv.reviews.map((r) => `
            <div class="review-card">
              <div class="review-author">${esc(r.author_name)} ${r.verified_purchase ? `<span class="verified-pill">✓ Verified Purchase</span>` : ""}</div>
              <div style="font-size:12.5px;margin:2px 0;">${stars(r.rating)} <strong>${esc(r.title)}</strong></div>
              <p style="margin:3px 0 0;font-size:13px;color:var(--ink-secondary);">${esc(r.comment)}</p>
            </div>
          `).join("") : `<p style="font-size:13px;color:var(--ink-muted);">Be the first to review this product!</p>`}
        </div>
      </div>
    `;
  }

  function renderAuthModal(state) {
    if (state.authUser) {
      return `
        <button class="icon-btn modal-close" data-action="close-auth">${ICONS.close}</button>
        <h3 style="margin:0 0 4px;">${esc(state.authUser.full_name)}</h3>
        <p style="margin:0 0 14px;font-size:13px;color:var(--ink-muted);">${esc(state.authUser.email)} · ${esc(state.authUser.member_tier.toUpperCase())}</p>
        <div style="display:grid;gap:8px;">
          <button class="btn btn-yellow" data-action="switch-tier" data-tier="${state.memberTier === "prime" ? "standard" : "prime"}">${state.memberTier === "prime" ? "Switch to Standard" : "Activate Prime (-5% + Free Ship)"}</button>
          <button class="btn btn-outline" data-action="nav" data-route="orders">View Orders &amp; Tracking</button>
          <button class="btn btn-outline" data-action="logout" style="color:var(--deal-red);">Sign Out</button>
        </div>
      `;
    }
    const isReg = state.authMode === "register";
    return `
      <button class="icon-btn modal-close" data-action="close-auth">${ICONS.close}</button>
      <h3 style="margin:0 0 12px;">${isReg ? "Create Meridian Account" : "Sign in to Meridian.in"}</h3>
      <div class="auth-tabs">
        <button class="btn btn-sm ${!isReg ? "btn-dark" : "btn-outline"}" data-action="auth-mode" data-mode="login">Sign In</button>
        <button class="btn btn-sm ${isReg ? "btn-dark" : "btn-outline"}" data-action="auth-mode" data-mode="register">Create Account</button>
      </div>
      <div id="auth-error-box"></div>
      <form id="auth-form" class="form-grid" data-mode="${state.authMode}">
        ${isReg ? `<div><label class="form-label">Full name</label><input class="input" name="full_name" required placeholder="Your name" /></div>` : ""}
        <div><label class="form-label">Email</label><input class="input" name="email" type="email" required placeholder="you@example.com" /></div>
        <div><label class="form-label">Password</label><input class="input" name="password" type="password" required minlength="4" placeholder="4+ characters" /></div>
        <button class="btn btn-yellow" type="submit" style="margin-top:4px;">${isReg ? "Create Account" : "Sign In"}</button>
      </form>
      <p style="font-size:11.5px;color:var(--ink-muted);margin:10px 0 0;">Secured locally with salted PBKDF2-HMAC-SHA256 hashing &amp; bearer session tokens.</p>
    `;
  }

  function renderCompareTray(state) {
    const items = state.compareIds.map((id) => state.products.find((p) => p.id === id)).filter(Boolean);
    if (!items.length) return "";
    return `
      <div class="compare-thumbs">
        ${items.map((p) => `<div class="compare-thumb" title="${esc(p.name)}"><img src="${esc(p.image_path)}" alt="" /></div>`).join("")}
      </div>
      <span style="font-size:13px;font-weight:700;">${items.length}/3 selected</span>
      <button class="btn btn-yellow btn-sm" data-action="open-compare">Compare Now</button>
      <button class="btn btn-outline btn-sm" style="background:transparent;color:#fff;border-color:#555;" data-action="clear-compare">Clear</button>
    `;
  }

  function renderCompareModal(state) {
    const items = state.compareIds.map((id) => state.products.find((p) => p.id === id)).filter(Boolean);
    if (!items.length) return "";
    const specKeys = Array.from(new Set(items.flatMap((p) => Object.keys(p.specs || {}))));
    return `
      <button class="icon-btn modal-close" data-action="close-compare">${ICONS.close}</button>
      <h2 style="margin:0 0 14px;font-size:20px;">Side-by-Side Product Comparison</h2>
      <div class="table-wrap">
        <table class="data-table compare-table">
          <thead>
            <tr>
              <th>Feature</th>
              ${items.map((p) => `<th class="compare-col-head"><img src="${esc(p.image_path)}" alt="${esc(p.name)}" /><div>${esc(p.name)}</div></th>`).join("")}
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>Price</strong></td>${items.map((p) => `<td style="text-align:center;font-weight:800;font-size:16px;">${inr(p.pricing?.final_price ?? p.base_price)}</td>`).join("")}</tr>
            <tr><td><strong>Discount</strong></td>${items.map((p) => `<td style="text-align:center;color:var(--deal-red);font-weight:700;">${discountPct(p.compare_at_price, p.pricing?.final_price ?? p.base_price)}% off</td>`).join("")}</tr>
            <tr><td><strong>Rating</strong></td>${items.map((p) => `<td style="text-align:center;">${stars(p.rating)} (${p.rating.toFixed(1)})</td>`).join("")}</tr>
            <tr><td><strong>Stock</strong></td>${items.map((p) => `<td style="text-align:center;">${p.stock_qty} units</td>`).join("")}</tr>
            ${specKeys.map((k) => `<tr><td><strong>${esc(k)}</strong></td>${items.map((p) => `<td style="text-align:center;">${esc(p.specs?.[k] || "—")}</td>`).join("")}</tr>`).join("")}
            <tr><td><strong>Action</strong></td>${items.map((p) => `<td style="text-align:center;"><button class="btn btn-yellow btn-sm" data-action="add-cart" data-id="${esc(p.id)}">Add to Cart</button></td>`).join("")}</tr>
          </tbody>
        </table>
      </div>
    `;
  }

  function renderMenuDrawer(state) {
    return `
      <div class="drawer-header"><strong style="font-size:16px;">Hello, ${state.authUser ? esc(state.authUser.full_name.split(" ")[0]) : "Shopper"}</strong><button class="icon-btn" data-action="close-menu">${ICONS.close}</button></div>
      <div class="drawer-body">
        <div class="menu-section-title">Trending</div>
        <button class="menu-link" data-action="browse-price" data-max="600">Deals under ₹600 <span>›</span></button>
        <button class="menu-link" data-action="browse-price" data-max="1500">Deals under ₹1,500 <span>›</span></button>
        <button class="menu-link" data-action="scroll-spin">Spin Zone (Win ₹300) <span>›</span></button>
        <hr style="border:0;border-top:1px solid var(--border);width:100%;" />
        <div class="menu-section-title">Departments</div>
        ${state.categories.map((c) => `<button class="menu-link" data-action="browse-cat" data-category="${esc(c.name)}">${esc(c.name)} (${c.count}) <span>›</span></button>`).join("")}
        <hr style="border:0;border-top:1px solid var(--border);width:100%;" />
        <div class="menu-section-title">Platform Tools</div>
        <button class="menu-link" data-action="nav" data-route="admin">Seller &amp; Inventory Admin <span>›</span></button>
        <button class="menu-link" data-action="nav" data-route="architecture">5-Layer Architecture <span>›</span></button>
        <button class="menu-link" data-action="nav" data-route="analytics">Analytics &amp; Sparkline <span>›</span></button>
        <button class="menu-link" data-action="nav" data-route="orders">Orders &amp; Live Tracking <span>›</span></button>
        <button class="menu-link" data-action="open-shortcuts">Keyboard Shortcuts <span>›</span></button>
      </div>
    `;
  }

  function renderLocationModal(state) {
    const presets = ["Jabalpur 482001", "Mumbai 400001", "Bengaluru 560001", "New Delhi 110001", "Hyderabad 500001", "Pune 411001"];
    return `
      <button class="icon-btn modal-close" data-action="close-location">${ICONS.close}</button>
      <h3 style="margin:0 0 6px;">Choose your location</h3>
      <p style="margin:0 0 12px;font-size:13px;color:var(--ink-muted);">Enter a PIN code or city to check delivery options.</p>
      <form id="location-form" style="display:flex;gap:8px;margin-bottom:12px;">
        <input class="input" id="location-input" required value="${esc(state.location)}" />
        <button class="btn btn-yellow" type="submit">Apply</button>
      </form>
      <div class="chip-row">${presets.map((c) => `<button class="pill-btn" data-action="pick-location" data-loc="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    `;
  }

  function renderShortcutsModal() {
    const rows = [
      ["Focus Search bar", "Alt + /"],
      ["Open Shopping Cart", "Shift + Alt + C"],
      ["Go to Home", "Shift + Alt + H"],
      ["Go to Orders", "Shift + Alt + O"],
      ["Toggle Shortcuts", "Shift + Alt + Z"],
      ["Close Modal / Drawer", "Esc"],
    ];
    return `
      <button class="icon-btn modal-close" data-action="close-shortcuts">${ICONS.close}</button>
      <h3 style="margin:0 0 10px;">Keyboard Shortcuts</h3>
      ${rows.map(([l, k]) => `<div class="kbd-row"><span>${l}</span><span class="kbd-chip">${k}</span></div>`).join("")}
    `;
  }

  function renderFooter(state) {
    return `
      <button class="back-to-top" data-action="scroll-top">Back to top</button>
      <div class="footer-cols">
        <div class="wrap footer-grid">
          <div><h4>Platform</h4><button class="footer-link" data-action="nav" data-route="admin">Seller Admin Console</button><button class="footer-link" data-action="nav" data-route="architecture">5-Layer Architecture</button><button class="footer-link" data-action="nav" data-route="analytics">CloudWatch &amp; A/B Analytics</button></div>
          <div><h4>Departments</h4><button class="footer-link" data-action="browse-cat" data-category="Mobiles">Mobiles &amp; 5G</button><button class="footer-link" data-action="browse-cat" data-category="Audio">Audio</button><button class="footer-link" data-action="browse-cat" data-category="Toys">Soft Toys</button><button class="footer-link" data-action="browse-cat" data-category="Personal Care">Personal Care</button></div>
          <div><h4>Deals</h4><button class="footer-link" data-action="browse-price" data-max="600">Under ₹600</button><button class="footer-link" data-action="browse-price" data-max="1500">Under ₹1,500</button><button class="footer-link" data-action="scroll-spin">Spin Zone Coupons</button></div>
          <div><h4>Account</h4><button class="footer-link" data-action="open-auth">${state.authUser ? "Profile & Sign Out" : "Sign In / Register"}</button><button class="footer-link" data-action="nav" data-route="orders">Orders &amp; Tracking</button><button class="footer-link" data-action="open-wish">Saved Wishlist (${state.wishlist.length})</button></div>
        </div>
      </div>
      <div class="footer-bottom"><strong style="color:#fff;">meridian.in</strong> · Advanced 5-Layer Commerce Platform (PBKDF2 Auth · Verified Reviews · Comparison Matrix · Admin CRUD · Rate-Limited Gzip Gateway).</div>
    `;
  }

  window.meridianUI = {
    renderHeader, renderHome, renderCatalog, renderAdmin, renderArchitecture,
    renderAnalytics, renderOrders, renderCartDrawer, renderWishlistDrawer,
    renderMenuDrawer, renderProductModal, renderAuthModal, renderCompareTray,
    renderCompareModal, renderLocationModal, renderShortcutsModal, renderFooter, formatTimer,
  };
})();
