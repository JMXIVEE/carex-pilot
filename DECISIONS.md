# CAREX PILOT — Architectural & Technical Decisions

This log records all settled decisions from the Master Build Prompt and technical decisions made where details were unspecified.

## A. Settled Decisions (from Specification Section 1)

| ID | Decision |
| :--- | :--- |
| S-01 | **Database:** MySQL 8.0 only, with versioned migrations. No secondary databases. |
| S-02 | **AI:** Gemini API only, called exclusively from the backend. No separate Document AI. |
| S-03 | **Styling:** Tailwind CSS with 21st.dev (shadcn/ui-based) components restyled to CAREX PILOT brand tokens. |
| S-04 | **Administrators:** Never created through public registration; created solely via `npm run admin:create`. |
| S-05 | **Payments:** Required for Instant Care (₹99) and Premium (₹199/mo) & Family Care (₹499/mo) subscriptions. Normal bookings confirm upon caretaker acceptance unless `REQUIRE_PAYMENT_FOR_BOOKING=true`. |
| S-06 | **Owner Emails:** Event notifications only to `ADMIN_NOTIFY_EMAIL` (local `.env`: `jxsh70@gmail.com`), never passwords, hashes, reset links, OTPs, session tokens, or cookies. |

## B. Technical Decisions

| ID | Area | Decision | Rationale |
| :--- | :--- | :--- | :--- |
| T-01 | Language | **JavaScript (ESM)** across `client/` and `server/` | Spec Section 3 specifies "JavaScript, or TypeScript if the existing project uses it." This is a greenfield project; JS ESM with `zod` runtime schemas keeps builds fast and dependency footprint minimal. |
| T-02 | ORM / Migrations | **Knex.js + `mysql2`** | Explicit SQL migrations, clean transaction control (`knex.transaction`), row-level locking (`forUpdate()`), parameterized queries everywhere, and works cleanly with a least-privilege MySQL user (no `DROP`/`GRANT` needed at runtime). |
| T-03 | Auth Sessions | **Opaque server-side sessions in MySQL** (`sessions` table, SHA-256 hashed session token stored in DB, raw 32-byte random token in `httpOnly; SameSite=Lax; Secure` cookie) | Allows instant server-side revocation on logout/password reset, easy "Remember me" expiry extension (e.g. 24h vs 30d), and zero JWT revocation complexity. (`JWT_SECRET` is still supported in env config for future signed tokens or webhook/CSRF HMAC derivation if needed, renamed/documented clearly.) |
| T-04 | CSRF Protection | **Double-submit HMAC-bound CSRF cookie/header** (`X-CSRF-Token` tied to session + `SameSite=Lax`) | Works cleanly with cookie auth across Vite dev proxy and production same-origin/CORS allowlist without storing state in localStorage. |
| T-05 | Password Hashing | **Argon2id** (`argon2` package) | OWASP-recommended memory-hard hashing with explicit tuned parameters (`memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`). |
| T-06 | Background Jobs | **MySQL-backed `background_jobs` table + in-process polling worker** | Avoids adding Redis (respects single-database rule S-01). Supports retries with exponential backoff, immediate sends for registrations & security alerts, and a 15-minute batched digest for successful patient/caretaker logins. |
| T-07 | Mock Modes | Centralized `server/src/config/modes.js` detecting missing keys for Gemini, Razorpay, Google Maps, SMTP, and ClamAV | Every mock response is stamped `[MOCK]` in logs/DB/API metadata and surfaced via a visible UI banner on the app and Admin Dashboard. Never pretends mock data is real. |
| T-08 | Location Distance | Google Maps Distance Matrix / Geocoding when `GOOGLE_MAPS_API_KEY` is configured; **Haversine straight-line distance** (clearly marked approximate / `[MOCK]`) when key is absent | Lets matching and nearby discovery work truthfully offline while keeping exact addresses strictly gated to owner + accepted caretaker. |
| T-09 | Slot Locking & Double Booking | `appointments` table stores `caretaker_id`, `slot_date`, `start_time`, `end_time`, `active_slot_key` (nullable generated/managed column cleared on `cancelled`/`rejected`) with a `UNIQUE` index, plus transactional `SELECT ... FOR UPDATE` overlap check | Prevents race-condition double booking even for overlapping variable-duration appointments under concurrent requests. |
| T-10 | Image Re-encoding | Use `sharp` to decode, strip EXIF metadata, resize, and re-encode profile photos to WebP/JPEG | Defends against polyglot image uploads and embedded metadata leaks while capping file sizes. |
| T-11 | Document Storage | Private directory `server/storage/private/` (configurable via `PRIVATE_STORAGE_DIR`) outside any static mount; random UUID filenames; MIME + extension + magic-byte verification (`file-type` / custom magic header checks) | Prevents path traversal and unauthorized public access. Downloads go through `authenticate -> requireRole -> ownership` with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`. |
| T-12 | Antivirus Scanning | Optional ClamAV integration stub; if `CLAMAV_HOST` is unset/unavailable, document the gap explicitly in `SECURITY.md` and UI admin audit notes | Windows local dev typically lacks `clamd`; failing silently would be dishonest, so the gap is documented clearly. |
| T-13 | Fonts | Load `Manrope` and `DM Sans` via Google Fonts (`@fontsource/manrope` and `@fontsource/dm-sans` self-hosted in `client/` bundle for production reliability and strict CSP compliance) | Avoids external font network dependencies, respects strict CSP, and guarantees no fallback to Inter/Geist/system fonts. |
| T-14 | Matching Experience Ceiling | Experience sub-score capped at **10 years** (`min(years, 10) / 10`) | Documented ceiling prevents distortion from outlier values while meaningfully rewarding 0–10 years of caregiving experience. |
| T-15 | Instant Care Expiry & Refund | Request window: **15 minutes** from payment verification. If no caretaker accepts before expiry, mark `expired` and automatically trigger refund status `refund_pending`/`refunded` (simulated `[MOCK]` in mock gateway) | Clear, predictable rule matching Section 15. |
| T-16 | `auth_events` Retention | Default **90 days** (`AUTH_EVENTS_RETENTION_DAYS=90`), pruned by scheduled job | Balances security auditing against privacy minimization. |
| T-17 | Free Tier Search Limit | **5 matching/search queries per day** for Free plan; unlimited for Premium and Family Care | Concrete backend-enforced entitlement demonstrating subscription middleware. |
| T-18 | File Upload Max Size | **5 MB** per document or profile image | Matches Section 23 example; enforced in Multer and validated post-read. |
| T-19 | `REQUIRE_PAYMENT_FOR_BOOKING` | Defaults to `false`. When `true`, normal booking creates an appointment in `pending_payment` and requires Razorpay/mock verification before confirming | Implements Section 1 settled decision without code changes. |
| T-20 | Owner Login Digest | Successful `patient` and `caretaker` logins are queued into a 15-minute digest; `admin` logins, failed-login bursts (≥3 in 10 min), lockouts, and all registrations send immediately | Implements Section 6.5 precisely without inbox flooding. |
| T-21 | Website Reference Image | **Resolved:** User confirmed proceeding with the 4 attached PDFs (`UI.pdf`, `login UI.pdf`, `Mapping.pdf`, `Payment.pdf`) and brand palette tokens in `DESIGN_NOTES.md`. | User decision following Section 4.1 pause. |

## C. Owner Overrides & Feature Additions (Post-Showcase Port)

| ID | Area | Decision | Rationale |
| :--- | :--- | :--- | :--- |
| O-01 | Frontend UI | Ported owner's Google AI Studio showcase UI into `client/src/aistudio/` with a split-screen `AuthPortal.tsx` wired to the live MySQL/Express backend. | Explicitly requested by owner while preserving real Argon2id auth, RBAC, CSRF, and MySQL persistence. |
| O-02 | CareX AI Assistant Access | Opened `POST /api/assistant/chat` to **everyone** (guests, Free, Premium, Family, Caretakers, Admins) via `optionalAuth` + `aiLimiter` + `requireCsrf`, retaining medical safety & 112/108 emergency guardrails. | Explicitly requested by owner ("make Ai Assistant work for everyone not only for Subscribers"). |
| O-03 | Compulsory Caretaker Certificate + 2-Stage Gemini → Admin Approval | Caretakers must upload a real PDF/JPG/PNG certificate during Sign Up or in their dashboard (no sample-file bypass). Step 1: Live Gemini AI (`gemini-flash-lite-latest` with fallback) inspects the document (`isQualifiedCaretaker`, `authenticityScore`, extracted fields, flags, recommendation). Step 2: Every certificate is routed to `admin_review_pending` and sends a live approval request notification to every active Administrator, who makes the final Approve / Reject / Request Resubmission decision (logged to `admin_logs`). | Explicitly requested by owner ("the ai should check first and send me the request to accept or not"). |
| O-04 | Profile Editing, Photos & Live Chat | Added `users.profile_photo_path` (re-encoded WebP via `sharp`), widened `guardians.emergency_phone` to `varchar(120)`, synchronized `patients.age` & `emergency_contact` with `guardians` & `care_requirements`, and added authenticated Patient ↔ Caretaker chat via `/api/messages/*` backed by MySQL `messages`. | Explicitly requested by owner. |
