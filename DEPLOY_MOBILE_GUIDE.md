# CAREX PILOT — Phone & 24/7 Cloud Deployment Guide

Use **Option 2** whenever you want a quick link on your phone while your laptop is on, and **Option 1** when you want CAREX PILOT live **24/7 even when your laptop is switched off**.

---

## Option 1: Free 24/7 Live Website (GitHub + Cloud MySQL + Render)

Your project already includes `render.yaml` and serves both the React website and Express API from **one single HTTPS URL** (no CORS/cookie headaches on phones!).

### Step 1 — Push Your Code to GitHub
*(Your `server/.env` passwords and API keys are automatically excluded by `.gitignore`.)*
1. Create a free account at **https://github.com** and click **New repository** (name it `carex-pilot`, Private or Public).
2. Open PowerShell inside your `CARE X PILOT` folder and run:
   ```powershell
   git init
   git add .
   git commit -m "Initial CAREX PILOT full-stack release"
   git branch -M main
   git remote add origin https://github.com/<YOUR-USERNAME>/carex-pilot.git
   git push -u origin main
   ```

### Step 2 — Create a Free Online MySQL Database (Aiven)
1. Sign up free at **https://aiven.io** (no credit card required for the Free MySQL plan).
2. Click **Create service → MySQL → Free plan** (choose a nearby region like Mumbai / Singapore / Europe).
3. Once it turns **Running**, copy the **Service URI** (it starts with `mysql://avnadmin:...@...aivencloud.com:.../defaultdb?ssl-mode=REQUIRED`).
   *(Tip: Remove `?ssl-mode=REQUIRED` from the end of the URI if Knex warns about unknown query options — SSL is handled automatically by `server/src/config/db.js`.)*

### Step 3 — Deploy on Render (1 Click with `render.yaml`)
1. Sign in at **https://render.com** using your GitHub account.
2. Click **New + → Blueprint**, select your `carex-pilot` repository, and click **Apply**.
3. Render reads `render.yaml` and prompts you for your secret environment variables:
   - `DATABASE_URL` → Paste your Aiven MySQL URI from Step 2.
   - `GEMINI_API_KEY` → Paste your Gemini API key from `server/.env`.
   - `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL` → Copy from your `server/.env`.
   - `BOOTSTRAP_ADMIN_NAME` → e.g. `SUBRAMANIYA BHARATHI.P`
   - `BOOTSTRAP_ADMIN_EMAIL` → `jxsh70@gmail.com`
   - `BOOTSTRAP_ADMIN_PASSWORD` → Choose a strong password (min 12 chars, letters + numbers). *(Only runs once if the admin email doesn't exist yet; you can delete this variable from Render after your first login!)*
   - Leave `APP_URL`, `API_URL`, `CORS_ORIGIN` blank on first deploy — the server automatically uses Render's `RENDER_EXTERNAL_URL`!
4. Wait ~3 minutes for build + automatic MySQL migrations (`AUTO_MIGRATE_ON_BOOT=true`).
5. Your permanent HTTPS URL (e.g. `https://carex-pilot.onrender.com`) is now live 24/7!

### Step 4 — Put It on Your Phone Home Screen Like an App
- **Android (Chrome):** Open your `https://...onrender.com` link → tap **⋮ (top right)** → **Add to Home screen** → **Install / Add**.
- **iPhone (Safari):** Open your `https://...onrender.com` link → tap **Share (↑)** → **Add to Home Screen**.

---

## Option 2: Instant Phone Link While Your Laptop Is ON

### A. Same Wi-Fi (Zero Setup)
Make sure your phone is on the **same Wi-Fi** as your laptop, then open:
- `http://<your-laptop-Wi-Fi-IP>:4000` (single-URL production build) or `http://<your-laptop-Wi-Fi-IP>:5173` (live dev server).

### B. Anywhere on Mobile Data (4G / 5G) — 1-Click HTTPS Tunnel
Double-click **`START-PHONE-TUNNEL.bat`** in your project folder.
It opens a secure `https://something.trycloudflare.com` URL you can open on any phone anywhere in the world while your laptop is on!

---

## Honest Notes on Free Tiers
- **Render Free Sleep:** After 15 minutes of inactivity, Render pauses the container; the first visit takes ~30–45 seconds to wake up.
- **Uploaded Files:** Profile photos and certificates uploaded on Render's free disk reset whenever you redeploy (database records in Aiven MySQL stay permanent).
