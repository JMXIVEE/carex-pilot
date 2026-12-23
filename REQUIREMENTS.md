# CAREX PILOT — Requirements Traceability Matrix

Status values: `Not started` | `In progress` | `Done` | `Blocked` | `Mock only`

> Updated at the end of every phase. Initial Phase 1 baseline: all implementation items are `Not started` (workspace is empty, Node.js missing, website reference image pending).

## 1. Roles & Responsibilities (Section 2)

| ID | Requirement | Implemented in | Test | Status |
| :--- | :--- | :--- | :--- | :--- |
| ROL-01 | Patient/Guardian: manage patient profile(s), care requirements, find/compare caretakers, view qualifications, get AI matches, book/manage appointments, pay online, subscribe, Instant Care, rate/review, CareX AI Assistant | TBD | TBD | Not started |
| ROL-02 | Caretaker: register & profile, upload certs/IDs, AI document analysis, manage skills/experience/qualifications, set availability/schedules, receive/accept/reject bookings, manage ongoing/completed services, track earnings & reviews | TBD | TBD | Not started |
| ROL-03 | Administrator: manage patients/caretakers/accounts/permissions, review documents, approve/reject/request resubmission, monitor appointments/payments/subscriptions/Instant Care, moderate reviews & complaints, view real stats & revenue, maintain security & audit logs | TBD | TBD | Not started |

## 2. Core Features (Sections 5–21)

| ID | Requirement | Implemented in | Test | Status |
| :--- | :--- | :--- | :--- | :--- |
| FEA-01 | Login-first single `/login` page with role selector UX hint, generic errors, show/hide password, remember me, forgot/reset password, lockout, redirect by server role | `client/src/pages/auth/LoginPage.jsx`, `server/src/services/authService.js` | Unit passed; AT-01..03 pending MySQL | In progress |
| FEA-02 | Public registration `/register` for Patient/Guardian and Caretaker only (no admin signup) | `client/src/pages/auth/RegisterPage.jsx`, `server/src/routes/authRoutes.js` | Unit passed; AT-01..02 pending MySQL | In progress |
| FEA-03 | CLI admin creation (`npm run admin:create`) | `server/src/scripts/admin-create.js` | AT-02 pending MySQL | In progress |
| FEA-04 | Owner email notifications (`ADMIN_NOTIFY_EMAIL`, event-only, no credentials/hashes/tokens, 15-min login digest, immediate registration/admin/lockout alerts, `[MOCK EMAIL]` mode, background queue) | `server/src/services/emailQueueService.js`, `server/src/jobs/worker.js` | Unit escaping passed; AT-05 pending MySQL | In progress |
| FEA-05 | Transactional user emails (welcome, password reset, doc approved/rejected, booking/payment confirmations) | `server/src/services/emailQueueService.js` (welcome & reset done) | AT-05 pending MySQL | In progress |
| FEA-06 | Patient/Guardian profile management + Care Requirements (8 categories; Family Care multiple profiles) | TBD | AT-09 | Not started |
| FEA-07 | Caretaker public profile (no private docs exposed) + dashboard + weekly/date/leave availability | TBD | AT-09 | Not started |
| FEA-08 | Smart Caretaker Matching (30/20/15/15/10/5/5 weights, missing-data renormalization, transparent reasons, filters, sorting, Favorites) | TBD | AT-07 | Not started |
| FEA-09 | AI-Based Document Verification (upload PDF/JPG/PNG, Gemini JSON-schema extraction & analysis or `[MOCK]`, admin final decision, Verified badge, `admin_logs`) | TBD | AT-11 | Not started |
| FEA-10 | Appointment Booking (state machine, concurrent double-booking prevention, `REQUIRE_PAYMENT_FOR_BOOKING` toggle, notifications) | TBD | AT-08, AT-09 | Not started |
| FEA-11 | Location & Google Maps Integration (referrer-restricted browser key, server distance calc, approximate distance, exact address privacy masking) | TBD | TBD | Not started |
| FEA-12 | Instant Care (₹99, priority matching, non-emergency disclaimer, expiry & refund rule) | TBD | TBD | Not started |
| FEA-13 | Subscription System (Free ₹0, Premium ₹199/mo, Family Care ₹499/mo, backend middleware entitlements, history, cancel/renew) | TBD | AT-12 | Not started |
| FEA-14 | Online Payment System (Razorpay or `[MOCK]`, backend order creation, signature check, raw-body webhook validation, idempotency, retry loop, receipt with copyable reference) | TBD | AT-10 | Not started |
| FEA-15 | CareX AI Assistant (Gemini backend, safety prompt, rate/length caps, no cross-user data leak, subscription gate, full-screen mobile) | TBD | AT-12 | Not started |
| FEA-16 | Ratings & Reviews (1–5 stars, 5 categories, completed-only unique constraint, admin moderation) | TBD | AT-09 | Not started |
| FEA-17 | Notifications (centralized centre, unread count, read/unread, `aria-live` toasts, all 14 event types) | TBD | AT-09, AT-11 | Not started |
| FEA-18 | Admin Dashboard (real DB stats, 5 charts, mock-mode banner, complaints, reports, users/caretakers management) | TBD | AT-02, AT-11 | Not started |
| FEA-19 | Contact Us form (stored in `contact_messages`, validated, rate-limited) | TBD | AT-14 | Not started |
| FEA-20 | Privacy page repeating sign-in activity / owner-notification notice | TBD | AT-14 | Not started |

## 3. All 16 Required Pages (Section 27)

| ID | Page | Route | Implemented in | Test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| PAG-01 | Home (Landing Page, 14 sections) | `/` | TBD | AT-14, AT-15 | Not started |
| PAG-02 | About Us | `/about` | TBD | AT-14 | Not started |
| PAG-03 | Find Caretakers | `/caretakers` | TBD | AT-14 | Not started |
| PAG-04 | How It Works | `/how-it-works` | TBD | AT-14 | Not started |
| PAG-05 | Services | `/services` | TBD | AT-14 | Not started |
| PAG-06 | Pricing | `/pricing` | TBD | AT-14 | Not started |
| PAG-07 | Login | `/login` | TBD | AT-01, AT-03, AT-15 | Not started |
| PAG-08 | Registration | `/register` | TBD | AT-01, AT-02 | Not started |
| PAG-09 | Patient Dashboard | `/patient/*` | TBD | AT-01, AT-09, AT-14 | Not started |
| PAG-10 | Caretaker Dashboard | `/caretaker/*` | TBD | AT-01, AT-11, AT-14 | Not started |
| PAG-11 | Administrator Dashboard | `/admin/*` | TBD | AT-02, AT-11, AT-14 | Not started |
| PAG-12 | Caretaker Profile | `/caretakers/:id` | TBD | AT-14 | Not started |
| PAG-13 | Appointment Booking | `/book/:caretakerId` | TBD | AT-08, AT-09, AT-14 | Not started |
| PAG-14 | Payment & Checkout | `/payments/checkout/:id` & `/payments` | TBD | AT-10, AT-14 | Not started |
| PAG-15 | CareX AI Assistant | `/patient/assistant` | TBD | AT-12, AT-14 | Not started |
| PAG-16 | Contact Us | `/contact` | TBD | AT-14 | Not started |

*(Additional supporting routes: `/forgot-password`, `/reset-password`, `/privacy`.)*

## 4. All 13 Modules (Section 27)

| ID | Module | Implemented in | Test | Status |
| :--- | :--- | :--- | :--- | :--- |
| MOD-01 | User Authentication | TBD | AT-01..AT-05 | Not started |
| MOD-02 | Patient Management | TBD | AT-06, AT-09 | Not started |
| MOD-03 | Caretaker Management | TBD | AT-06, AT-09 | Not started |
| MOD-04 | AI Document Verification | TBD | AT-11 | Not started |
| MOD-05 | Smart Caretaker Matching | TBD | AT-07 | Not started |
| MOD-06 | Appointment Booking | TBD | AT-08, AT-09 | Not started |
| MOD-07 | Location and Maps | TBD | TBD | Not started |
| MOD-08 | Online Payment | TBD | AT-10 | Not started |
| MOD-09 | Subscription Management | TBD | AT-12 | Not started |
| MOD-10 | Instant Care | TBD | TBD | Not started |
| MOD-11 | Ratings and Reviews | TBD | AT-09 | Not started |
| MOD-12 | Notifications | TBD | AT-09, AT-11 | Not started |
| MOD-13 | Administrator Dashboard | TBD | AT-02, AT-11 | Not started |

## 5. End-to-End Business Workflow (Section 25)

| ID | Workflow Step | Test | Status |
| :--- | :--- | :--- | :--- |
| WFL-01 | Patient registers -> profile -> care requirements -> smart matching -> select caretaker -> book -> (payment if required / retry loop) -> caretaker accepts -> service completed -> rating & review | AT-09, AT-10 | Not started |
| WFL-02 | Caretaker registers -> profile -> upload documents -> AI analysis -> admin review -> Verified badge + notification -> set availability -> receive/accept -> provide service -> complete | AT-11 | Not started |
| WFL-03 | Admin login -> dashboard -> manage users/caretakers -> review documents -> monitor bookings/payments/subscriptions/Instant Care/complaints/reports | AT-02, AT-11 | Not started |

## 6. Security Controls (Section 23)

| ID | Control | Implemented in | Test | Status |
| :--- | :--- | :--- | :--- | :--- |
| SEC-01 | Argon2id password hashing (no plaintext in DB/logs/emails) | TBD | AT-04 | Not started |
| SEC-02 | Secure server-side sessions (`httpOnly`, `SameSite=Lax`, `Secure` in prod, expiry) | TBD | AT-01 | Not started |
| SEC-03 | Login throttling + temporary lockout + generic non-enumerating errors | TBD | AT-03 | Not started |
| SEC-04 | Password reset: single-use, hashed, expiring token, non-enumerating response | TBD | AT-03 | Not started |
| SEC-05 | Deny-by-default RBAC (`authenticate -> requireRole -> ownership`) & IDOR tests on every `:id` route | TBD | AT-06 | Not started |
| SEC-06 | `zod` validation on body/query/params stripping unknown fields | TBD | AT-06 | Not started |
| SEC-07 | Rate limiting (stricter on login, register, reset, contact, AI, payment) | TBD | AT-13 | Not started |
| SEC-08 | CORS allowlist from env + CSRF protection for cookie-authenticated mutations | TBD | AT-13 | Not started |
| SEC-09 | `helmet` strict CSP (Google Maps + Razorpay only), HSTS, nosniff, frame/referrer policies, `x-powered-by` off | TBD | AT-13 | Not started |
| SEC-10 | Body size limits, parameterized SQL only, no stack traces in production, redacted request logs | TBD | AT-13 | Not started |
| SEC-11 | XSS protection (React escaping, no `dangerouslySetInnerHTML`) | TBD | AT-13 | Not started |
| SEC-12 | File security (ext/MIME/magic bytes, 5 MB limit, random UUID filenames, private storage outside public, auth download with `Content-Disposition` + `nosniff`, image re-encode, ClamAV gap noted) | TBD | AT-11 | Not started |
| SEC-13 | Env security (fail-fast validation, `.env` in `.gitignore`, `.env.example`, no secrets in `VITE_*` or `dist/`, production source maps disabled) | TBD | AT-13 | Not started |
| SEC-14 | Email header/HTML injection prevention (escaped user inputs, reject CRLF) | TBD | AT-05 | Not started |
| SEC-15 | Least-privilege DB user instructions + audit logs (`admin_logs`) + `auth_events` retention | TBD | AT-11 | Not started |
| SEC-16 | Repository audit (secret scan, `npm audit`, `depcheck`, exposed file check) + `SECURITY.md` | TBD | AT-16 | Not started |

## 7. Design, Accessibility & Calibration (Sections 4, 24, 27)

| ID | Requirement | Test | Status |
| :--- | :--- | :--- | :--- |
| DES-01 | `DESIGN_NOTES.md` completed from all 4 PDFs + brand palette (confirmed by user) | Manual | Done |
| DES-02 | Brand tokens, Manrope + DM Sans, radius hierarchy (10/16/28/pill), flat grounds, Lucide icons, restrained motion (`prefers-reduced-motion`) | Manual | Not started |
| DES-03 | Divergent dashboards (Patient: warm off-white/forest card-led; Caretaker: sage/teal schedule-led; Admin: dark navy/sage table+chart-led) | Manual | Not started |
| DES-04 | Shared `Button` component + calibrated `UI_ACTIONS.md` + Playwright tests on every action | AT-14 | Not started |
| DES-05 | Responsive check at 360, 768, 1280 px + 44 px touch targets + keyboard/focus + axe/Lighthouse pass | AT-15 | Not started |
| DES-06 | `THIRD_PARTY.md` tracking all 21st.dev / shadcn components & licenses | AT-15 | Not started |
