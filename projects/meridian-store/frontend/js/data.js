/* Offline fallback catalog (₹ INR) & 5-layer architecture blueprint */

window.MERIDIAN_SEED = {
  blueprint: {
    platform: "Meridian.in Commerce Platform",
    version: "2.0.0",
    layers: [
      {
        id: "frontend",
        layer: "Frontend",
        technologies: "HTML5, CSS3, JavaScript (TypeScript on select surfaces), React, AngularJS, Redux",
        notes: "Core storefront pages rely heavily on custom rendering and internal UI libraries, with React/Node.js appearing on specific subdomains or newer flows.",
        localImplementation: "Custom HTML5/CSS3/JS mega-marketplace storefront with modular UI component renderer, horizontal promo carousel, interactive Spin Zone wheel, and a Redux-style unidirectional store.",
        liveFiles: ["frontend/index.html", "frontend/styles.css", "frontend/js/store.js", "frontend/js/components.js"],
        endpoints: ["/"]
      },
      {
        id: "backend",
        layer: "Backend & Services",
        technologies: "Python, Node.js (select subdomains), plus legacy/specialized languages like Perl or Ruby in specific areas",
        notes: "Java and Python are widely associated with high-throughput services; exact per-service stacks stay internal.",
        localImplementation: "Python 3.13 REST service tier handling catalog, search, pricing, recommendations, coupons, location, cart, orders, and analytics; Node.js edge gateway/BFF handling API Gateway routing, response caching, and edge headers.",
        liveFiles: ["backend/server.py", "backend/services.py", "gateway/server.js"],
        endpoints: ["/api/products", "/api/cart", "/api/coupon", "/api/location", "/api/orders"]
      },
      {
        id: "databases",
        layer: "Databases & Storage",
        technologies: "DynamoDB, Amazon S3, Amazon Redshift, MySQL (plus internal datastores)",
        notes: "Mix of NoSQL/key-value, relational, object storage, and warehousing depending on latency and query patterns.",
        localImplementation: "SQLite using MySQL-compatible DDL (16 ₹ INR SKUs & orders), JSON key-value store mirroring DynamoDB (carts, sessions, coupons, location, A/B assignments), local bucket mirroring S3 (assets & receipts), and JSONL event log mirroring Redshift.",
        liveFiles: ["data/schema.sql", "backend/storage.py", "data/dynamodb_kv.json", "data/redshift_events.jsonl", "data/s3_bucket/"],
        endpoints: ["/api/storage/inspector"]
      },
      {
        id: "cloud",
        layer: "Cloud & Delivery",
        technologies: "AWS (EC2, VPC, EBS, Route 53, CloudFront, API Gateway, Kinesis, CloudWatch), HTTP/3, Akamai (edge/CDN roles)",
        notes: "Networking and edge routing combine Amazon infrastructure with third-party CDN/proxy layers on certain paths.",
        localImplementation: "Node.js gateway emits HTTP/3 Alt-Svc, Akamai/CloudFront-style X-Edge-Cache headers, and CloudWatch-style live latency/throughput metrics; Kinesis-style event ingestion feeds the local warehouse.",
        liveFiles: ["gateway/server.js", "deploy/aws-reference.md"],
        endpoints: ["/api/metrics", "/api/health"]
      },
      {
        id: "ai",
        layer: "AI, Search & Analytics",
        technologies: "Internal ranking/recommendation systems, AWS ML services (e.g., SageMaker), Adobe Analytics (select subdomains), A/B testing",
        notes: "Search, pricing, and personalization are decoupled behind APIs.",
        localImplementation: "Decoupled Search ranking API (BM25-inspired relevance + max_price filter + score breakdown), Recommendation API (session affinity + rating), Dynamic Pricing API (stock/demand curve + Prime 5% discount), A/B Experiment engine, and real-time analytics funnel.",
        liveFiles: ["backend/services.py", "frontend/js/api.js"],
        endpoints: ["/api/search", "/api/recommendations", "/api/pricing", "/api/ab-test", "/api/events", "/api/analytics"]
      }
    ]
  },
  products: [
    { id: "p-mob-01", name: "Nova M4 Pro 5G (7000mAh, 128GB)", category: "Mobiles", base_price: 14999, compare_at_price: 19999, rating: 4.5, review_count: 14820, stock_qty: 19, sku: "MRD-MOB-001", badge: "25% Off", image_path: "assets/phone.svg", summary: "Massive 7000mAh mega-battery smartphone with 6.7-inch 120Hz display, 50MP camera, and 45W fast charging.", specs: { Battery: "7000mAh Li-Polymer", Display: "6.7\" 120Hz AMOLED", Memory: "6GB / 128GB", Camera: "50MP + 8MP" }, tags: ["mobile", "phone", "5g", "battery", "7000mah"], demand_index: 1.32, featured: true },
    { id: "p-toy-02", name: "Cuddle Cloud Soft Panda Plush (32cm)", category: "Toys", base_price: 399, compare_at_price: 799, rating: 4.8, review_count: 9640, stock_qty: 84, sku: "MRD-TOY-102", badge: "50% Off", image_path: "assets/plush.svg", summary: "Ultra-soft hypoallergenic velvet plush panda stuffed animal — washable, cuddly, and gift-ready.", specs: { Size: "32 cm", Fabric: "Micro-plush", Wash: "Machine washable", Age: "1+ yrs" }, tags: ["toy", "soft toy", "plush", "panda", "gift"], demand_index: 1.28, featured: true },
    { id: "p-trm-03", name: "TrimX Pro Precision Groomer & Trimmer", category: "Personal Care", base_price: 999, compare_at_price: 1699, rating: 4.6, review_count: 21310, stock_qty: 56, sku: "MRD-PRC-203", badge: "41% Off", image_path: "assets/trimmer.svg", summary: "Skin-safe dual-edge stainless steel trimmer with IPX7 washability, USB-C charge, and 90-minute runtime.", specs: { Blade: "Dual-edge steel", Runtime: "90 mins", Charging: "USB-C", Waterproof: "IPX7" }, tags: ["trimmer", "grooming", "personal care"], demand_index: 1.26, featured: true },
    { id: "p-cas-04", name: "MagShield Matte Magnetic Phone Case", category: "Accessories", base_price: 599, compare_at_price: 1299, rating: 4.7, review_count: 8410, stock_qty: 120, sku: "MRD-ACC-304", badge: "54% Off", image_path: "assets/case.svg", summary: "Drop-tested shockproof matte phone cover with strong built-in magnetic ring and raised camera lip.", specs: { Protection: "2.4m drop", Ring: "N52 magnet", Finish: "Anti-smudge matte", Fit: "Tactile" }, tags: ["case", "cover", "iphone", "accessories"], demand_index: 1.22, featured: true },
    { id: "p-ear-05", name: "Pulse Air TWS Earbuds (48h Playback)", category: "Audio", base_price: 1299, compare_at_price: 3499, rating: 4.5, review_count: 17540, stock_qty: 48, sku: "MRD-AUD-405", badge: "63% Off", image_path: "assets/earbuds.svg", summary: "Crystal-clear true wireless earbuds with AI ENC calling, low-latency mode, and 48-hour playback.", specs: { Battery: "48 hrs", Drivers: "13mm titanium", Latency: "45ms", Rating: "IPX5" }, tags: ["earbuds", "tws", "wireless", "audio"], demand_index: 1.29, featured: true },
    { id: "p-ket-06", name: "BrewCraft 1.8L Stainless Electric Kettle", category: "Home", base_price: 849, compare_at_price: 1495, rating: 4.6, review_count: 11290, stock_qty: 34, sku: "MRD-HOM-506", badge: "43% Off", image_path: "assets/kettle.svg", summary: "Rapid 1500W food-grade stainless steel kettle with boil-dry protection and auto shut-off.", specs: { Capacity: "1.8L", Power: "1500W", Body: "304 Steel", Safety: "Auto cut-off" }, tags: ["kettle", "kitchen", "home"], demand_index: 1.16, featured: false },
    { id: "p-anc-07", name: "Aura Studio ANC Over-Ear Headphones", category: "Audio", base_price: 4999, compare_at_price: 7999, rating: 4.9, review_count: 4248, stock_qty: 14, sku: "MRD-AUD-607", badge: "Best Seller", image_path: "assets/headphones.svg", summary: "Adaptive hybrid noise cancellation with 42-hour battery life and plush memory-foam earcups.", specs: { Driver: "40mm", Battery: "42 hrs", Link: "BT 5.4 / USB-C", Weight: "248 g" }, tags: ["headphones", "wireless", "anc", "audio"], demand_index: 1.21, featured: true },
    { id: "p-kbd-08", name: "Slate 75 Wireless Mechanical Keyboard", category: "Electronics", base_price: 5499, compare_at_price: 8999, rating: 4.8, review_count: 1864, stock_qty: 22, sku: "MRD-ELC-708", badge: "Editor Pick", image_path: "assets/keyboard.svg", summary: "Compact 75% gasket-mount wireless mechanical keyboard with hot-swappable tactile switches.", specs: { Layout: "75%", Chassis: "Aluminum", Battery: "240 hrs", Mode: "2.4G / BT" }, tags: ["keyboard", "mechanical", "electronics"], demand_index: 1.12, featured: false },
    { id: "p-wtc-09", name: "Kronos AMOLED Calling Smartwatch", category: "Electronics", base_price: 2499, compare_at_price: 5999, rating: 4.7, review_count: 7532, stock_qty: 9, sku: "MRD-ELC-809", badge: "Low Stock", image_path: "assets/smartwatch.svg", summary: "Crisp AMOLED display, Bluetooth calling, SpO2 monitoring, and 7-day battery backup.", specs: { Display: "AMOLED", Case: "44mm alloy", Waterproof: "5 ATM", Battery: "7 days" }, tags: ["smartwatch", "watch", "electronics"], demand_index: 1.27, featured: true },
    { id: "p-lmp-10", name: "Arc Halo Rechargeable LED Desk Lamp", category: "Home", base_price: 1199, compare_at_price: 2199, rating: 4.8, review_count: 3419, stock_qty: 38, sku: "MRD-HOM-910", badge: "45% Off", image_path: "assets/lamp.svg", summary: "Eye-care glare-free LED study and desk lamp with 3 color modes and touch dimming.", specs: { CRI: "97+", Modes: "3 color", Control: "Touch bar", Power: "USB-C" }, tags: ["lamp", "desk", "home"], demand_index: 1.05, featured: false },
    { id: "p-bag-11", name: "Nomad Waterproof Laptop Backpack 24L", category: "Fashion", base_price: 1499, compare_at_price: 2999, rating: 4.9, review_count: 5973, stock_qty: 26, sku: "MRD-FSH-1011", badge: "Top Rated", image_path: "assets/backpack.svg", summary: "Structured weatherproof commuter backpack with padded 16-inch laptop sleeve.", specs: { Capacity: "24L", Laptop: "16\"", Shell: "Waterproof nylon", Warranty: "2 yrs" }, tags: ["backpack", "bag", "fashion"], demand_index: 1.14, featured: false },
    { id: "p-mug-12", name: "Terma Vacuum Ceramic Coffee Mug", category: "Home", base_price: 499, compare_at_price: 899, rating: 4.6, review_count: 6642, stock_qty: 95, sku: "MRD-HOM-1112", badge: "44% Off", image_path: "assets/tumbler.svg", summary: "Double-walled insulated travel tumbler with spill-proof sip lid keeping drinks hot for 6 hours.", specs: { Volume: "355 ml", Coat: "Ceramic", Hot: "6 hrs", Cold: "12 hrs" }, tags: ["mug", "tumbler", "coffee", "home"], demand_index: 1.09, featured: false },
    { id: "p-spk-13", name: "Mono Pulse Fabric Bluetooth Speaker", category: "Audio", base_price: 2199, compare_at_price: 3999, rating: 4.7, review_count: 2308, stock_qty: 17, sku: "MRD-AUD-1213", badge: "Limited", image_path: "assets/speaker.svg", summary: "Punchy 20W acoustic Bluetooth speaker wrapped in woven fabric with 14-hour battery.", specs: { Output: "20W", Battery: "14 hrs", Link: "BT 5.3 / AUX", Finish: "Fabric" }, tags: ["speaker", "bluetooth", "audio"], demand_index: 1.08, featured: false },
    { id: "p-chg-14", name: "Volt 65W Fast GaN Charger Hub", category: "Accessories", base_price: 1799, compare_at_price: 3299, rating: 4.8, review_count: 10755, stock_qty: 64, sku: "MRD-ACC-1314", badge: "45% Off", image_path: "assets/charger.svg", summary: "Compact multi-port fast charging adapter with surge protection and USB-C PD 3.0 output.", specs: { Output: "65W PD", Ports: "3x C, 1x A", Safety: "BIS certified", Build: "GaN" }, tags: ["charger", "fast charger", "accessories"], demand_index: 1.24, featured: false },
    { id: "p-std-15", name: "Elevate Foldable Aluminum Laptop Stand", category: "Accessories", base_price: 699, compare_at_price: 1499, rating: 4.9, review_count: 15102, stock_qty: 71, sku: "MRD-ACC-1415", badge: "53% Off", image_path: "assets/stand.svg", summary: "Sturdy ergonomic anodized aluminum laptop riser with anti-slip silicone pads.", specs: { Material: "Aluminum", Fit: "11\"-17\"", Weight: "260 g", Pads: "Silicone" }, tags: ["stand", "laptop", "accessories"], demand_index: 1.18, featured: false },
    { id: "p-ssd-16", name: "Nexus 1TB Pocket External NVMe SSD", category: "Electronics", base_price: 7499, compare_at_price: 11999, rating: 4.8, review_count: 2489, stock_qty: 21, sku: "MRD-ELC-1516", badge: "Pro Gear", image_path: "assets/ssd.svg", summary: "High-speed portable NVMe SSD delivering up to 2,000 MB/s transfers with IP65 sealing.", specs: { Capacity: "1 TB", Speed: "2000 MB/s", Port: "USB-C 3.2", Rating: "IP65" }, tags: ["ssd", "storage", "electronics"], demand_index: 1.1, featured: false }
  ]
};
