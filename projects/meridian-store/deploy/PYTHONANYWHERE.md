# Deploy Meridian.in on PythonAnywhere (Free Plan)

Because Meridian.in's backend uses **only the Python standard library** and serves the complete frontend, you can host the entire marketplace free on [pythonanywhere.com](https://www.pythonanywhere.com) (no credit card required, no Node.js needed).

## Step 1: Create a Free Account & Clone the Repo
1. Sign up for a **Beginner (Free)** account at [pythonanywhere.com](https://www.pythonanywhere.com).
2. Open a **Bash Console** from your Dashboard and run:
   ```bash
   git clone https://github.com/satyam687/meridian-commerce-platform.git
   ```
   *(If you already cloned it earlier, run `cd ~/meridian-commerce-platform && git pull`.)*

## Step 2: Create a Web App
1. Go to the **Web** tab → **Add a new web app**.
2. Click **Next** → choose **Manual configuration** → select **Python 3.13** (or the newest Python 3.10+ version available).
3. Click **Next** to finish creating the app.

## Step 3: Edit the WSGI Configuration File
1. On the **Web** tab, click the **WSGI configuration file** link (e.g. `/var/www/YOURUSERNAME_pythonanywhere_com_wsgi.py`).
2. **Replace the entire file** with:
   ```python
   import sys
   from pathlib import Path

   PROJECT_ROOT = str(Path.home() / "meridian-commerce-platform" / "projects" / "meridian-store")
   if PROJECT_ROOT not in sys.path:
       sys.path.insert(0, PROJECT_ROOT)

   from backend.wsgi import application  # noqa: F401
   ```
3. Click **Save**.

## Step 4: Configure Static Files (Fast Edge Serving)
On the **Web** tab under **Static files**, add:
- **URL:** `/assets/`
- **Directory:** `/home/YOURUSERNAME/meridian-commerce-platform/projects/meridian-store/frontend/assets`

## Step 5: Reload & Open Your Live Site
1. Click the green **Reload** button on the **Web** tab.
2. Open **`https://YOURUSERNAME.pythonanywhere.com`**!

Verify:
- `https://YOURUSERNAME.pythonanywhere.com/api/health` → `{"status": "ok", ...}`
- `https://YOURUSERNAME.pythonanywhere.com/api/products` → all 16 ₹ INR products!

> **Note:** On PythonAnywhere's free plan, the Node.js gateway (`gateway/server.js`) is not needed — `backend/wsgi.py` serves the full website, APIs, auth, reviews, tracking, admin console, SQLite DB, KV store, S3 receipts, and analytics directly!
