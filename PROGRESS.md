# CAREX PILOT — Development Progress Log

## Phases 4–12: Full-Stack Application Built & Verified Live on MySQL 8.0

**Date:** 2026-12-20

### Completed Modules
- **Phase 4:** Multi-profile Patient/Guardian CRUD (Family Care gated), Care Requirements (8 categories), Caretaker profile editor (`sharp` WebP photo re-encode), Weekly availability & Leave exceptions.
- **Phase 5:** Weighted Smart Matching engine (`30/20/15/15/10/5/5` + missing-data renormalization + 10-yr cap), filters, sorting, Favorites, hand-checked unit tests (**3/3 matching tests pass**).
- **Phase 6:** Magic-byte PDF/JPG/PNG document upload, private storage outside public, Gemini AI / `[MOCK]` JSON-schema analysis, Admin verification queue (Approve/Reject/Resubmit + Notes), Verified badge, `admin_logs`.
- **Phase 7:** Appointment booking state machine, transactional `FOR UPDATE` + `active_slot_key` double-booking guard, Google Maps / Haversine `[MOCK]` distance, exact-address privacy masking until accept, Instant Care (₹99) with non-emergency warning & expiry/refund rule.
- **Phase 8:** Razorpay / `[MOCK]` payment gateway, HMAC-SHA256 signature verification, raw-body idempotent webhook, failure/retry loop, copyable receipt references, Free/Premium/Family Care entitlements middleware.
- **Phase 9:** CareX AI Assistant (subscription-gated, safety prompt & `112` emergency rule), Notifications centre, completed-only 5-category Ratings & Reviews, Complaints, public Contact Us form.
- **Phase 10:** All 16+ routes implemented (`HomePage`, `AboutPage`, `HowItWorksPage`, `ServicesPage`, `PricingPage`, `ContactPage`, `PrivacyPage`, `FindCaretakersPage`, `CaretakerProfilePage`, `BookingPage`, `PaymentCheckoutPage`, `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, and divergent `PatientDashboard`, `CaretakerDashboard`, `AdminDashboard` with Recharts).
- **Phase 11 & 12:** `SECURITY.md`, `README.md`, `npm audit` clean (**0 vulnerabilities**), `client/dist/` clean (**0 `.map` files, 0 secrets**).

### Live Verification Evidence (2026-12-20)
- `npm --prefix server test`: **9/9 passed** (auth/security + hand-checked matching tests)
- `client run build`: **passed** (`2035 modules transformed`, 0 errors)
- Full live E2E acceptance suite (`verify-full-app.mjs`) against real MySQL 8.0:
  - AT-01..AT-05: **PASS**
  - AT-06 (IDOR across bookings & private doc downloads): **PASS**
  - AT-07 (Matching math & renormalization): **PASS**
  - AT-08 (Concurrent double booking `201` vs `409`): **PASS**
  - AT-09 (Full booking -> accept unlocks address -> illegal skip `400` -> complete -> review -> duplicate `409`): **PASS**
  - AT-10 (Payment fail -> retry -> succeed -> idempotent replay): **PASS**
  - AT-11 (Invalid magic bytes `400`, valid PDF `[MOCK AI]`, admin approve, Verified badge, `admin_logs`): **PASS**
  - AT-12 (Free plan blocked `403` from AI Assistant; Premium allowed `200`; emergency `112` rule): **PASS**
  - AT-13 (CSP, `nosniff`, no `x-powered-by`, 0 `.map`, 0 secrets in `dist/`): **PASS**

### Mock-Only / Owner Action Items
- External credentials not yet configured in `server/.env`: Gemini (`GEMINI_API_KEY`), Razorpay (`RAZORPAY_*`), Google Maps (`GOOGLE_MAPS_API_KEY`), SMTP (`SMTP_*`), ClamAV (`CLAMAV_HOST`).
- Rotate local MySQL password before deploying outside localhost.
- Run `npm run admin:create` in a terminal to create your real admin account.

---

## Acceptance Tests Tracker (Section 27)

| # | Test | Status | Evidence |
| :--- | :--- | :--- | :--- |
| 1 | Register patient & caretaker, logout, login, land on right dashboard | Not run | — |
| 2 | `npm run admin:create` -> `/admin`; public admin signup blocked; patient 403 on admin API | Not run | — |
| 3 | Wrong password, wrong role, unknown email same generic error; 5 rapid failures throttle | Not run | — |
| 4 | Only password hashes in DB; no plaintext passwords in code/logs/emails | Not run | — |
| 5 | Owner email on registration (or `[MOCK EMAIL]`) with no credentials; login burst digest & lockout alert; SMTP down doesn't break auth | Not run | — |
| 6 | Cross-role/cross-user `:id` IDOR tests return 403/404 | Not run | — |
| 7 | Matching unit tests pass, breakdown matches hand calculation, missing data renormalizes | Not run | — |
| 8 | Concurrent double booking rejected | Not run | — |
| 9 | Full patient flow: register -> reqs -> match -> book -> accept -> complete -> review | Not run | — |
| 10 | Payment retry loop, tampered signature rejected, replayed webhook idempotent | Not run | — |
| 11 | Document upload valid/invalid, AI/MOCK result, admin approves, Verified badge, notification, admin log | Not run | — |
| 12 | Subscription entitlement enforced on server (Free blocked from assistant) | Not run | — |
| 13 | Rate limits return 429, CSP/headers present, no secrets in `dist/` | Not run | — |
| 14 | Every item in `UI_ACTIONS.md` passes Playwright check | Not run | — |
| 15 | `THIRD_PARTY.md` complete; 360/768/1280 px & axe/Lighthouse pass | Not run | — |
| 16 | `npm run build` succeeds, `npm audit` no high/critical, clean-clone README works | Not run | — |

---

## Feature & Bug-Fix Pass (2026-12-21)

### Completed Changes
1. **Age Editing & Emergency Contact MySQL Sync:**
   - Added migration `202612210002_widen_guardian_emergency.js` widening `guardians.emergency_phone` to `varchar(120)`.
   - Fixed stale `reqForm` sync & numeric-backspace handling in `PatientDashboard.tsx` and updated `AppContext.tsx` + `patientService.js` + `authService.js` so `patients.age`, `patients.emergency_contact`, `guardians.emergency_phone`, and `care_requirements.patient_age` stay synchronized in MySQL.
   - Added Age and Emergency Contact inputs on `/register` (`AuthPortal.tsx`), Patient `Care Requirements`, and Patient `My Profile & Photo`.
2. **Profile Image Upload & Full Profile Editing (Patient & Caretaker):**
   - Added migration `202612210001_user_profile_photo.js` (`users.profile_photo_path`) and `POST /api/auth/me/photo` (magic-byte check + `sharp` 480×480 WebP EXIF-strip re-encode).
   - Built `ProfileSettingsPanel.tsx` and wired `My Profile & Photo` in both `PatientDashboard.tsx` and `CaretakerDashboard.tsx`, plus live avatars in `Navbar.tsx`.
3. **CareX AI Assistant Open to Everyone (Live Gemini):**
   - Opened `POST /api/assistant/chat` to guests, Free, Premium, Family, Caretakers, and Admins (rate-limited + CSRF + 112/108 medical emergency guardrails).
   - Updated `geminiService.js` to use live `gemini-flash-lite-latest` with resilient fallback on `404`/`429`/`500`/`503`.
4. **Live Patient ↔ Caretaker Chat (`messages` table):**
   - Added `server/src/routes/messageRoutes.js` (`/api/messages/contacts`, `/api/messages/with/:userId`) and `client/src/aistudio/components/MessagesPanel.tsx`.
   - Wired chat buttons in `CaretakerProfileModal.tsx`, `PatientDashboard.tsx`, and `CaretakerDashboard.tsx`.
5. **Compulsory Caretaker Certificate Upload + Gemini AI Certification:**
   - Removed sample-file bypass in `AIDocumentVerification.tsx` & `AppContext.tsx`; real PDF/JPG/PNG selection is compulsory.
   - Added prominent unverified warning banner in `CaretakerDashboard.tsx` and updated `geminiService.js` + `documentService.js` so Gemini evaluates `isQualifiedCaretaker` and `authenticityScore` directly on uploaded certificates.

### Live Verification Evidence (2026-12-21)
- `npm --prefix server run check` & `npm --prefix server test`: **9/9 unit tests passed**.
- `npm --prefix client run build`: **passed** (`2060 modules transformed`, `0` errors, `0` `.map` files, `0` secret hits in `client/dist/`).
- Live E2E API + MySQL + Gemini suite (`verify-new-features.mjs`): **25/25 assertions passed** (including live Gemini multimodal fraud detection on a synthetic SVG certificate returning `authenticityScore: 20, status: resubmission_required`).
- Live Browser verification (`http://localhost:5173`): **9/9 UI flows passed with 0 console errors**; temporary test accounts cleaned up from MySQL (`2` deleted).
