# Meridian Commerce Platform

A complete, zero-dependency runnable e-commerce storefront and interactive **5-Layer Architecture Explorer** built from your stack specification.

## Quick Start

### Option 1: Single-command Python server (simplest)
```powershell
python backend/server.py
```
Open **http://127.0.0.1:8000** in your browser.

### Option 2: Full Dual-Service Mode (Python Origin + Node.js API Gateway / Edge Proxy)
```powershell
./start.ps1 -Mode gateway
```
Or in two terminals:
1. `python backend/server.py` (Origin API on `:8000`)
2. `node gateway/server.js` (Edge Proxy / BFF with micro-caching & HTTP/3 `Alt-Svc` headers on `:3000`)

Open **http://127.0.0.1:3000** in your browser.

### Option 3: Static Preview
You can also open `frontend/index.html` directly — the frontend gracefully falls back to client-side seed data when opened over `file://`.

## Included Views
- **Storefront** — Editorial hero (reacts live to A/B Variant A vs B), personalized recommendations, category filtering, wishlist, and slide-over checkout drawer.
- **Catalog** — Decoupled `/api/search` discovery workbench with live relevance score breakdown (`text_match`, `quality_prior`, `demand_boost`).
- **Architecture** — Interactive 5-layer explorer mapping your blueprint table to the live running files, live Storage Inspector (SQLite/MySQL, DynamoDB KV, S3 bucket, Redshift warehouse), live A/B & Prime tier switchers, and client request telemetry log.
- **Analytics** — Live funnel metrics, A/B conversion comparison, top search queries, and recent warehouse event stream.
- **Orders** — Persisted relational order history linked to real JSON receipts written to `data/s3_bucket/receipts/`.

## Folder Structure
- `frontend/` — HTML5, CSS3, JS (Redux-style `store.js`, decoupled `api.js`, modular `components.js`, custom SVG studio artwork in `assets/`)
- `backend/` — Python 3.13 REST API (`server.py`), domain services (`services.py`), and polyglot storage abstraction (`storage.py`)
- `gateway/` — Node.js API Gateway / Edge Proxy (`server.js`)
- `data/` — MySQL-compatible `schema.sql`, `seed_products.json`, `dynamodb_kv.json`, `redshift_events.jsonl`, and `s3_bucket/`
- `deploy/aws-reference.md` — Production mapping to AWS EC2, VPC, EBS, Route 53, CloudFront, API Gateway, Kinesis, CloudWatch, SageMaker, Akamai, and HTTP/3
- `stack-blueprint.json` — Structured JSON of your 5-layer architecture table
