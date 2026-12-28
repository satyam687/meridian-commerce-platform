# Deploy Meridian.in on Railway

Deploy both services (**Python Origin API** + **Node.js Edge Gateway**) directly from `https://github.com/satyam687/meridian-commerce-platform`.

## Step 1: Create a Railway Project
1. Go to [railway.com](https://railway.com) → **New Project** → **Deploy from GitHub Repo**.
2. Select **`satyam687/meridian-commerce-platform`**.

## Step 2: Configure Service 1 — `backend` (Python Origin API)
1. In the service **Settings**:
   - **Service Name:** `backend`
   - **Root Directory:** `projects/meridian-store`
   - **Config File Path:** `railway.backend.json`
2. In **Variables**, add:
   ```env
   MERIDIAN_HOST=0.0.0.0
   PORT=8000
   ```
3. *(Recommended)* Add a **Volume** mounted at `/app/data` so SQLite orders, users, reviews, S3 receipts, and analytics events persist across redeploys.
4. Keep `backend` private (no public domain needed — Railway exposes it internally at `backend.railway.internal:8000`).

## Step 3: Configure Service 2 — `gateway` (Public Website & API Gateway)
1. Inside the same Railway project, click **+ New** → **GitHub Repo** → select **`satyam687/meridian-commerce-platform`** again.
2. In **Settings**:
   - **Service Name:** `gateway`
   - **Root Directory:** `projects/meridian-store`
   - **Config File Path:** `railway.gateway.json`
3. In **Variables**, add:
   ```env
   GATEWAY_HOST=0.0.0.0
   PORT=3000
   ORIGIN_HOST=backend.railway.internal
   ORIGIN_PORT=8000
   ```
4. In **Settings → Networking**, click **Generate Domain** (port `3000`).

## Step 4: Verify Live
- Open your generated `https://*.up.railway.app` URL.
- Check health endpoints:
  - `https://YOUR-DOMAIN/gateway/health` → `{"status":"ok",...}`
  - `https://YOUR-DOMAIN/api/health` → `{"status":"ok",...}`

## Troubleshooting
- If `/api/*` returns `502 Bad Gateway`, confirm `backend` is named **`backend`** and `PORT=8000` matches `ORIGIN_PORT=8000`. (Alternatively use `${{backend.RAILWAY_PRIVATE_DOMAIN}}` for `ORIGIN_HOST`.)
- Both servers automatically bind to Railway's `PORT` env var when set, and keep `8000` / `3000` defaults for local development.
