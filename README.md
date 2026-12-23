# CAREX PILOT

> Connecting People with the Right Care, at the Right Time.

A full-stack healthcare caregiving marketplace built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **MySQL 8.0** (Knex migrations).

## Features
- **Three independent roles:** Patient / Guardian (`/patient`), Caretaker (`/caretaker`), and Administrator (`/admin`) with distinct themes and strict server-side RBAC.
- **Authentication & Owner Notifications:** Argon2id hashing, opaque MySQL sessions (`httpOnly` cookies), CSRF protection, login throttling & lockout, single-use password resets, CLI-only admin creation (`npm run admin:create`), and event-only owner emails (with 15-minute login digest and `[MOCK EMAIL]` fallback).
- **Smart Caretaker Matching:** Transparent 0–100 weighted scoring (Care Requirement 30%, Skills 20%, Experience 15%, Availability 15%, Location 10%, Rating 5%, Verification 5%) with missing-data weight renormalization.
- **AI-Assisted Document Verification:** Magic-byte validation, private storage outside public directories, Gemini API JSON-schema extraction (or `[MOCK]` mode), and Administrator approval queue with `admin_logs`.
- **Appointments, Maps & Instant Care:** State machine with concurrent double-booking prevention, Google Maps distance (or Haversine `[MOCK]`), exact-address privacy masking until acceptance, and Instant Care (₹99) with non-emergency disclaimers.
- **Payments & Subscriptions:** Razorpay (or `[MOCK]` gateway with failure/retry loop), signature & raw-body webhook validation, idempotent processing, copyable receipts, and backend-enforced Free (₹0) / Premium (₹199/mo) / Family Care (₹499/mo) plans.
- **CareX AI Assistant, Reviews, Notifications & Complaints:** Subscription-gated AI helper with safety rules, completed-only 5-category reviews, notification centre, and working Contact Us form.

## Environment Variables (`server/.env`)
Copy `.env.example` to `server/.env`. Never commit real secrets.

| Variable | Purpose | Empty behavior |
| :--- | :--- | :--- |
| `DATABASE_URL` | MySQL 8.0 connection URI | Server fails fast |
| `JWT_SECRET` | Random secret (≥32 chars) | Server fails fast |
| `ADMIN_NOTIFY_EMAIL` | Owner notification inbox (events only, never credentials) | Skipped |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Nodemailer SMTP (Gmail requires 2-step verification + App Password) | `[MOCK EMAIL]` console log |
| `GEMINI_API_KEY` | Gemini API key (backend only) | `[MOCK]` simulated AI |
| `GOOGLE_MAPS_API_KEY` | Server Distance Matrix key | `[MOCK]` Haversine distance |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Razorpay credentials | `[MOCK]` payment gateway |
| `REQUIRE_PAYMENT_FOR_BOOKING` | `false` (default) or `true` | Normal bookings confirm on accept |

## Quick Start
1. Create the MySQL database & user (`scripts/setup-mysql.sql`).
2. Copy `.env.example` to `server/.env` and fill in `DATABASE_URL`, `JWT_SECRET`, and `ADMIN_NOTIFY_EMAIL`.
3. Install dependencies:
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
4. Run migrations and optional dev demo seed (`NODE_ENV=development` only):
   ```bash
   npm run migrate
   npm run seed:dev
   ```
5. Create an Administrator account (CLI only — no public admin signup):
   ```bash
   npm run admin:create
   ```
6. Start backend (`http://localhost:4000`) and frontend (`http://localhost:5173`):
   ```bash
   npm run dev:server
   npm run dev:client
   ```

## Tests & Build
```bash
npm run test:server   # Unit tests (Argon2id, schemas, crypto, matching engine)
npm run build         # Production client build (no source maps) + server check
npm run audit:all     # Security dependency audit
```

## Mock Mode Notice
When API or SMTP credentials are not configured, CAREX PILOT displays a visible **Mock Mode** banner in the UI and marks outputs with `[MOCK]` / `[MOCK EMAIL]`. It never fabricates live payments, AI verification results, or sent emails.
