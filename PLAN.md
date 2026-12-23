# CAREX PILOT — Execution Plan

> Connecting People with the Right Care, at the Right Time.

## 1. Phase 1 Inspection Summary

Inspected workspace: `c:\Users\subra\OneDrive\Desktop\CARE X PILOT` (2026-12-20).

| Check | Status | Details |
| :--- | :--- | :--- |
| Existing source files | Empty workspace | No `client/`, `server/`, `package.json`, `.env`, or source files exist yet. |
| Git repository | Not initialized | `.git` directory does not exist; no commit history to scan yet. |
| Node.js / npm | **Missing** | Neither `node` nor `npm` is in `PATH` or standard install locations (`C:\Program Files\nodejs`). Must be installed before Phase 2. |
| MySQL | Installed (binary present) | `C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe` and Workbench/Shell 8.0 found. `MySQL Shell 8.0\bin` is in `PATH`. Service status could not be checked from sandbox. |
| Python | Installed | `Python 3.14` available. |
| Secret scanners (`gitleaks`, `trufflehog`) | Not installed | Cannot run automated git-history secret scan yet. No files or git history exist currently; add `.gitignore` and scan once Git is initialized and scanner is available. |
| Dependency audit (`npm audit`, `depcheck`) | Not applicable yet | Will run in Phase 2 after installing `client/` and `server/` dependencies, and again in Phase 11. |
| Reference PDFs | Received (4/4) | `UI.pdf` (2 pp.), `login UI.pdf` (2 pp.), `Mapping.pdf` (3 pp.), `Payment.pdf` (2 pp.), plus 10 corresponding JPGs. |
| Flow-diagram image | **Not attached** | Full flow is transcribed verbatim in Section 25 of the Master Build Prompt; not blocking. |
| Website reference image | **Missing** | Per Section 4.1, stopping before UI design/build to request the website reference image (or confirmation to proceed using the 4 PDFs + brand system). |

## 2. Target Architecture

```text
CARE X PILOT/
├── client/                     # Vite + React + React Router + Tailwind CSS + shadcn/ui (21st.dev)
│   ├── src/
│   │   ├── app/                # Router, providers, auth context, error boundaries
│   │   ├── components/
│   │   │   ├── ui/             # Shared Button, Input, Dialog, Tabs, Table, Badge, Skeleton, Toast, etc.
│   │   │   ├── layout/         # PublicHeader, Footer, DashboardShell (Patient, Caretaker, Admin variants)
│   │   │   ├── auth/           # ProtectedRoute, RoleGate, OrganicLeafVisual
│   │   │   └── shared/         # MockModeBanner, EmptyState, ConfirmDialog, StarRating, MatchBreakdown
│   │   ├── features/           # Feature modules (landing, auth, patient, caretaker, admin, matching, booking, payments, maps, instantCare, assistant, reviews, notifications)
│   │   ├── lib/                # apiClient (CSRF + credentials), cn(), formatters, validators
│   │   └── styles/             # tokens.css, index.css (Manrope + DM Sans, brand CSS variables)
│   ├── index.html
│   └── package.json
├── server/                     # Node.js + Express + MySQL (Knex + mysql2)
│   ├── src/
│   │   ├── config/             # env.js (zod fail-fast validation), logger.js (redacted), db.js
│   │   ├── db/
│   │   │   ├── migrations/     # Ordered Knex SQL migrations for all 22 tables
│   │   │   └── seeds/          # Dev-only labeled demo data (NODE_ENV=development guard)
│   │   ├── middleware/         # authenticate, requireRole, ownership, csrf, rateLimit, validate, errorHandler, securityHeaders, subscriptionGuard
│   │   ├── models/             # Parameterized query repositories (no business logic in routes)
│   │   ├── services/           # auth, ownerEmail, emailQueue, matching, documents, gemini, maps, razorpay, booking, notifications, audit, storage
│   │   ├── controllers/        # Thin HTTP controllers
│   │   ├── routes/             # REST endpoints grouped by resource
│   │   ├── validation/         # zod schemas (strict / strip unknown)
│   │   ├── scripts/            # admin-create.js (npm run admin:create)
│   │   ├── jobs/               # Background job runner (email queue, 15-min login digest, Instant Care expiry, auth_events retention)
│   │   └── app.js / server.js
│   ├── storage/private/        # Private caretaker documents outside public static dirs
│   └── package.json
├── tests/e2e/                  # Playwright E2E + UI_ACTIONS calibration suite
├── .env.example                # Placeholder keys only (no secrets)
├── .gitignore
├── PLAN.md
├── DECISIONS.md
├── REQUIREMENTS.md
├── DESIGN_NOTES.md
├── PROGRESS.md
├── UI_ACTIONS.md               # Created in Phase 2, kept current every phase
├── THIRD_PARTY.md              # Created in Phase 2 for 21st.dev / shadcn components
├── SECURITY.md                 # Created in Phase 11
└── README.md                   # Created/updated through Phase 12
```

## 3. Database Schema Overview (MySQL 8.0)

22 core tables plus `background_jobs` and `favorites` / `patient_profiles` as needed:
`users`, `sessions`, `password_resets`, `auth_events`, `patients`, `guardians`, `caretakers`, `care_requirements`, `caretaker_documents`, `document_verifications`, `availability`, `availability_exceptions`, `appointments`, `payments`, `payment_webhook_events`, `subscriptions`, `instant_care_requests`, `reviews`, `notifications`, `messages`, `complaints`, `contact_messages`, `admin_logs`, `background_jobs`, `favorites`, `assistant_usage`.

All tables use `InnoDB`, `utf8mb4`, foreign keys, `created_at`/`updated_at`, appropriate `ENUM` or `CHECK` constraints, unique constraints (e.g., preventing double booking, one review per appointment, idempotent payment order/payment IDs), and indexes.

## 4. Twelve-Phase Roadmap

1. **Phase 1 — Project inspection** *(current)*: Inspect folder & environment, write `PLAN.md`, `DECISIONS.md`, `REQUIREMENTS.md`, `DESIGN_NOTES.md`, `PROGRESS.md`.
2. **Phase 2 — Foundation**: Install/verify Node.js, scaffold `client/` and `server/`, configure MySQL connection & Knex migrations, fail-fast env validation, security middleware skeleton, Tailwind + brand tokens + shared `Button` & core UI primitives, `THIRD_PARTY.md`, `UI_ACTIONS.md`, `git init`, `.gitignore`, `.env.example`.
3. **Phase 3 — Authentication, RBAC & Owner Notifications**: Register (Patient/Caretaker only), Login (role hint only, generic error, lockout), Logout, Sessions, Forgot/Reset Password, `npm run admin:create`, Owner email notifications (with 15-min login digest, immediate security/registration alerts, `[MOCK EMAIL]` fallback), minimal protected role dashboards. Verify acceptance tests 1–5 before continuing.
4. **Phase 4 — Core Profiles & Availability**: Patient/Guardian profile(s) (Family Care multi-profile ready), Care Requirements CRUD, Caretaker profile (photo re-encoding), Qualifications, Weekly availability + specific dates/leave/exceptions.
5. **Phase 5 — Smart Matching & Search**: Server-side weighted matching engine (30/20/15/15/10/5/5) with missing-data weight renormalization, plain-language breakdown, filters, sorting, Favorites, unit tests checked by hand.
6. **Phase 6 — Document Upload & AI Verification**: Magic-byte/MIME/size validation, private storage, Gemini extraction/analysis (or labelled `[MOCK]` mode) with JSON schema validation, Admin verification queue (Approve/Reject/Resubmission/Notes), Verified badge, `admin_logs`.
7. **Phase 7 — Booking, Maps & Instant Care**: Appointment state machine, transactional double-booking prevention (`SELECT ... FOR UPDATE` + unique slot guard), Google Maps JS & server distance (with privacy masking + Haversine fallback in mock mode), Instant Care (₹99) with expiry & refund rule.
8. **Phase 8 — Payments & Subscriptions**: Razorpay order creation, server signature verification, raw-body webhook validation, idempotency, retry loop (`pending_payment`), receipts, Free/Premium (₹199)/Family Care (₹499) subscription middleware entitlements, labelled `[MOCK]` gateway fallback.
9. **Phase 9 — AI Assistant, Notifications, Reviews & Complaints**: CareX AI Assistant (Gemini + safety system prompt + rate/length limits + subscription gate + mobile full-screen), centralized Notification centre & `aria-live` toasts, post-completion 5-category Ratings & Reviews, Complaints & Contact messages.
10. **Phase 10 — UI Completion**: Complete landing page (`/`) and all 16 pages, divergent Patient (warm off-white/forest, card-led), Caretaker (sage/teal, schedule-led), and Admin (dark navy/sage, table & chart-led) dashboards, responsive layouts at 360/768/1280 px.
11. **Phase 11 — Security Pass & Full Testing**: Full Section 23 audit, `npm audit`, `depcheck`, secret scan, IDOR/rate-limit/CSP/bundle tests, full Playwright run against `UI_ACTIONS.md`, axe/Lighthouse check, `SECURITY.md`.
12. **Phase 12 — Deployment**: Production build config, DB deployment guide, HTTPS/cookie/CORS hardening, backup/monitoring notes, clean-clone `README.md` verification.

## 5. Immediate Blockers Requiring User Input

1. **Missing website reference image** (Section 4.1 explicitly asks to stop and ask for it if missing).
2. **Node.js / npm installation**: Not found on this machine. Confirm whether you want Node.js LTS installed via `winget` (`OpenJS.NodeJS.LTS`) or will install it manually.
3. **MySQL access**: Confirm whether MySQL Server 8.0 service is running locally and how the local DB user credentials will be provided in `server/.env`.
