# CAREX PILOT — UI Actions & Calibration Registry

Every button, link, form submit, tab, toggle, and menu item is tracked here and verified in Playwright E2E tests (Acceptance Test #14).

## Phase 3 — Authentication & Minimal Protected Role Pages

| Page | Control | Expected Result | API Call | Test ID |
| :--- | :--- | :--- | :--- | :--- |
| `/login` | Role hint tab: Patient / Guardian | Selects UX hint tab; updates `aria-selected` | None (client UX hint only) | `login-role-patient` |
| `/login` | Role hint tab: Caretaker | Selects UX hint tab; updates `aria-selected` | None (client UX hint only) | `login-role-caretaker` |
| `/login` | Role hint tab: Administrator | Selects UX hint tab; updates `aria-selected` | None (client UX hint only) | `login-role-admin` |
| `/login` | Show/Hide password toggle | Toggles input `type` between `password` and `text` | None | `login-password-toggle` |
| `/login` | Remember me checkbox | Requests extended session duration | Passed in login body | `login-remember-me` |
| `/login` | Forgot password link | Navigates to `/forgot-password` | None | `login-forgot-link` |
| `/login` | Login submit button | Validates, shows loading, logs in, redirects to server role dashboard; generic error on mismatch/wrong password/unknown email | `POST /api/auth/login` | `login-submit` |
| `/login` | Register link | Navigates to `/register` | None | `login-register-link` |
| `/register` | Account type tab: Patient / Guardian | Shows Patient/Guardian registration fields | None | `register-role-patient` |
| `/register` | Account type tab: Caretaker | Shows Caretaker registration fields | None | `register-role-caretaker` |
| `/register` | Show/Hide password toggle | Toggles password visibility | None | `register-password-toggle` |
| `/register` | Create Account submit button | Validates fields, creates account (uniform non-enumerating success response), shows notice | `POST /api/auth/register` | `register-submit` |
| `/register` | Sign in link | Navigates to `/login` | None | `register-login-link` |
| `/forgot-password` | Send reset link submit | Uniform non-enumerating confirmation message | `POST /api/auth/forgot-password` | `forgot-submit` |
| `/forgot-password` | Back to login link | Navigates to `/login` | None | `forgot-back-link` |
| `/reset-password` | Reset password submit | Resets password if token valid; shows error if expired/used | `POST /api/auth/reset-password` | `reset-submit` |
| `/privacy` | Back to login / Home link | Navigates cleanly to `/` or `/login` | None | `privacy-back-link` |
| `/patient` | Logout button | Opens/confirms logout, clears server session & redirects to `/login` | `POST /api/auth/logout` | `dashboard-logout` |
| `/caretaker` | Logout button | Clears server session & redirects to `/login` | `POST /api/auth/logout` | `dashboard-logout` |
| `/admin` | Logout button | Clears server session & redirects to `/login` | `POST /api/auth/logout` | `dashboard-logout` |
| `/admin` | Refresh System Status | Re-fetches integration mock-mode status & account summary | `GET /api/admin/overview` | `admin-refresh-btn` |

*(Additional pages & controls will be appended in Phases 4–10.)*
