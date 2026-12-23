# CAREX PILOT — Security Review & Remaining Risks

**Date:** 2026-12-20

> No application is ever completely secure. This document records implemented controls, audit findings, fixes applied, and honest remaining risks.

## 1. Controls Implemented

| Area | Control | Location | Status |
| :--- | :--- | :--- | :--- |
| Password hashing | Argon2id (`memoryCost: 19456, timeCost: 2, parallelism: 1`), constant-time dummy check for unknown emails | `server/src/utils/password.js` | Verified (AT-04) |
| Sessions & cookies | Opaque 32-byte random token, SHA-256 hashed in MySQL `sessions`, `httpOnly; SameSite=Lax; Secure` in prod | `server/src/middleware/auth.js` | Verified |
| CSRF protection | Session-bound `X-CSRF-Token` header for authenticated mutations; double-submit cookie pre-auth | `server/src/middleware/auth.js` | Verified |
| RBAC & IDOR | Deny-by-default `authenticate -> requireRole(...) -> ownership` checks on every `:id` route | `server/src/routes/*.js` | Verified (AT-02, AT-06) |
| Admin creation | Disabled on public signup (`400`/`403`); CLI-only `npm run admin:create` | `server/src/scripts/admin-create.js` | Verified (AT-02) |
| Rate limiting & lockout | Tiered `express-rate-limit` limiters + 5-failure temporary lockout (`429`) + burst owner alert | `server/src/middleware/rateLimit.js`, `authService.js` | Verified (AT-03) |
| Input validation | Zod v4 schemas stripping unknown fields on auth, profile, requirement, booking, payment, review, contact | `server/src/validation/*.js` | Verified |
| SQL injection | Knex parameterized queries only | `server/src/services/*.js` | Verified |
| Security headers & CSP | Helmet strict CSP (Google Maps & Razorpay only), HSTS in prod, `nosniff`, `DENY` frameguard, `x-powered-by` disabled | `server/src/middleware/security.js` | Verified (AT-13) |
| File uploads & storage | Magic-byte checks (PDF/JPG/PNG), 5 MB limit, random UUID filenames, private storage outside public, auth-gated download with `Content-Disposition: attachment` + `nosniff`, `sharp` WebP re-encoding for photos | `documentService.js`, `caretakerService.js` | Verified (AT-11) |
| Payment integrity | Backend order creation, HMAC-SHA256 signature verification, raw-body webhook validation, unique `event_id` idempotency, retry loop | `server/src/services/paymentService.js` | Verified (AT-10) |
| Email safety | Event-only owner notifications (zero passwords/hashes/tokens), HTML escaping, CRLF rejection, retention pruning | `server/src/services/emailQueueService.js` | Verified (AT-05) |
| Privacy masking | Public listings show area/city & approx distance only; exact address hidden until caretaker accepts | `server/src/services/bookingService.js` | Verified (AT-09) |
| Client bundle | Production source maps disabled (`sourcemap: false`); 0 secrets or server env names found in `client/dist/` | `client/vite.config.js` | Verified |

## 2. Findings & Fixes Applied During Build

| Severity | Finding | Fix | Status |
| :--- | :--- | :--- | :--- |
| High | Initial `multer@1.4.5-lts.2` deprecation & vulnerabilities | Upgraded to `multer@2.x` | Fixed |
| High | `npm audit` flagged `nodemailer <=10.1.3`, `sharp <=0.35.5-rc.1`, `zod <4.6.6`, `react-router-dom <7.18.8` | Upgraded all four to latest patched releases; re-audited: **0 vulnerabilities** in both `client/` and `server/` | Fixed |
| Medium | Local dev MySQL password shared in chat for setup | Stored only in gitignored `server/.env`; rotate before any staging/production deploy | Action required by owner before deploy |

## 3. Honest Remaining Risks & Production Checklist

1. **Antivirus scanning (`ClamAV`):** `CLAMAV_HOST` is not configured in local Windows development. Uploaded documents are magic-byte validated and stored privately, but not virus-scanned. Configure ClamAV before public production launch.
2. **External services in `[MOCK]` mode:** `GEMINI_API_KEY`, `RAZORPAY_*`, `GOOGLE_MAPS_API_KEY`, and `SMTP_*` are blank in local `.env`. Live AI OCR, real payments, driving-distance matrix, and real email delivery require owner-supplied credentials.
3. **Git history secret scan:** `gitleaks` / `trufflehog` are not installed on this machine. No secrets have been committed (`server/.env` is in `.gitignore`). Install and run `gitleaks detect` before pushing to a remote repository.
4. **Least-privilege DB user split:** Local Workbench setup granted `CREATE/ALTER/INDEX/REFERENCES` to `carex_app` for convenience during initial migration. For production, create a separate `carex_migrator` user and revoke DDL grants from `carex_app` using `scripts/setup-mysql.sql`.
5. **HTTPS & `NODE_ENV=production`:** Local development runs over HTTP (`localhost`). Production deployment must terminate TLS (HTTPS), set `NODE_ENV=production` (enables `Secure` cookies, HSTS, and strict MySQL TLS), and set `TRUST_PROXY=1` behind a reverse proxy.
6. **Playwright full button sweep:** Live API acceptance checks passed against MySQL 8.0 and browser smoke-check passed on `/login` and `/`. Install `@playwright/test` to automate clicking every row in `UI_ACTIONS.md` as CI regression coverage.
