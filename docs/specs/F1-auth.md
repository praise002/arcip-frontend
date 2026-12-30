# Spec F1: Sign-in and sessions

**Status:** Approved (2026-12-25).
**Depends on:** F0; backend spec 019 (the `restored` flag on sign-in, committed as `ad3215b`)

## Goal

A person can register, verify their email, sign in with a password or Google, recover a forgotten
password and sign out. Their session survives reloads and several tabs, and protected pages stay
behind it.

## Why

Every backend route except sign-in needs a bearer token. Refresh tokens work once, so getting
refresh wrong logs people out at random. This is the riskiest foundation, so it comes first.

## Backend contract (read from the backend, not assumed)

| Route | Request | Success `data` | Errors the UI handles |
|---|---|---|---|
| `POST /auth/register` | `email, first_name, last_name?, password` | `{email}` (201), code emailed | 409 `user_already_exists`, 422, 429 |
| `POST /auth/verify-email` | `email, otp (6 digits), password` (the registration password) | `{access, refresh, restored}` | 400 `invalid_otp`, 429 |
| `POST /auth/resend-otp` | `email` | none; same answer whether or not sent | 429; at most 3 an hour, 2 minutes apart |
| `POST /auth/login` | `email, password` | `{access, refresh, restored}` | 401 `invalid_email_or_password`, 403 `account_not_verified`, 403 other (disabled), 429 |
| `GET /auth/google` | browser redirect; returns to `FRONTEND_CALLBACK_URL?code=&is_new=` or `?error=<err_code>` | | |
| `POST /auth/token/exchange` | `code` | `{access, refresh, restored}` | 401 `invalid_login_code` |
| `POST /auth/token/refresh` | refresh token as the bearer | `{access, refresh}`; each refresh token works once | 401 `invalid_token`, `refresh_token_required` |
| `POST /auth/logout` | refresh token as the bearer | none | |
| `POST /auth/logout/all` | access token | none | |
| `POST /auth/forgot-password` | `email` | none; same answer for unknown emails | 429 |
| `POST /auth/verify-reset-otp` | `email, otp` | `{reset_token}` (once, 10 minutes) | 400 `invalid_otp` |
| `POST /auth/reset-password` | `reset_token, new_password, confirm_new_password` | none; all sessions end | 401 invalid reset token, 422 |
| `GET /profile` | access token | `{id, first_name, last_name, email, company, plan, created_at}` | 401 |

`restored` is `true` when this sign-in ended a pending account deletion (the account is back, its
schedule is paused). It is `false` otherwise, and absent from `token/refresh` and `change-password`.

Password rules (server is the authority): 8-64 characters with an upper case letter, a lower case
letter, a digit and a symbol, and a zxcvbn strength of at least 3. Names are at most 50 characters.
Access tokens last 1 hour, refresh tokens 7 days.

## Out of scope

- Changing the password while signed in and the account deletion screen (F5). Restoring happens at sign-in, so there is no pending-deletion screen.
- Admin sign-in (F6).
- Two-step login, "remember me" options, social providers other than Google.
- Email change.

## Requirements

| ID | Requirement |
|---|---|
| R-AUT-1 | `src/lib/auth/` holds the user session: the access token in memory, the refresh token in `localStorage` under one key. Nothing else reads or writes either |
| R-AUT-2 | Refresh is single-flight: concurrent 401s in one tab share one refresh call, and across tabs a Web Locks lock (`arcip-refresh`) serialises refreshes. Inside the lock the stored refresh token is read fresh, so a token already rotated by another tab is the one used |
| R-AUT-3 | The client sends the access token, and on a 401 `invalid_token` or `access_token_required` refreshes once and replays the request once. A second 401 signs the user out |
| R-AUT-4 | Only a 401 from the refresh call (or no refresh token) signs the user out. A network failure or 5xx on refresh leaves the session as it is and surfaces the error |
| R-AUT-5 | On start, with a stored refresh token the app refreshes before showing protected content, behind a loading screen; with none it shows the public pages |
| R-AUT-6 | Signing out in one tab (or the refresh token being cleared) signs out the other tabs, through the `storage` event |
| R-AUT-7 | Routes are split into public (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/auth/callback`) and protected (everything else). A signed-out visitor to a protected URL goes to `/login` and returns to that URL after signing in; a signed-in visitor to a public auth page goes to `/`. The return path must be a same-origin path, never an absolute URL |
| R-AUT-8 | Registration form: email, first name, optional last name, password with confirmation and a live strength hint. Password rules and 422 field errors are shown on the fields. Success goes to `/verify-email`, passing the email and password in router state only (never in the URL, storage or logs) |
| R-AUT-9 | Verify page: a 6-digit code input (paste-friendly, numeric), submit, and "Resend code" with a visible cooldown of 2 minutes and a note of the hourly limit. If the page is opened without the password in router state (a reload), it asks for the password again together with the code. Success signs the user in and goes to `/` |
| R-AUT-10 | Login form: email and password. `account_not_verified` offers "Verify your email": it sends a code with `resend-otp` and goes to the verify page with the password in router state. Other 403s show a disabled-account message. Wrong credentials show one message that does not say which field was wrong |
| R-AUT-11 | "Continue with Google" navigates the browser to `${VITE_API_URL}/api/v1/auth/google`. `/auth/callback` reads `code` and exchanges it once (guarded against React strict-mode double calls), removes the code from the URL, signs in and goes to the saved return path or `/`. With `error=<err_code>` or a failed exchange it shows the mapped message and a link back to login |
| R-AUT-12 | Forgot password is three steps on one flow: email; code (with resend as in R-AUT-9); new password and confirmation. The reset token is held in memory only. Success goes to `/login` with a notice. The first step shows the same confirmation whether or not the account exists |
| R-AUT-13 | Sign out from the user menu calls `POST /auth/logout` with the refresh token and clears the session even if the call fails; "Sign out of all devices" calls `/auth/logout/all` then clears the session |
| R-AUT-14 | After sign-in the app loads `GET /profile` once into the query cache and shows the user's name in the app header. A placeholder protected home page (`/`) greets the user; real pages come in F2. Added 2026-12-30 at the user's request: a signed-out visitor to `/` sees a public home page with links to sign in and register |
| R-AUT-15 | A 429 shows "Too many attempts, try again in a minute" and disables the submit button for 30 seconds |
| R-AUT-16 | Every form: labels, `autocomplete` values (`email`, `current-password`, `new-password`, `one-time-code`), submit disabled while pending, focus moved to the first invalid field, errors announced with `aria-live` |
| R-AUT-17 | Tokens, codes and passwords are never written to the console, the URL, query cache keys or any storage other than the refresh token's single key |
| R-AUT-18 | After a password reset the stored refresh token (if any) is cleared, because the backend ended every session |
| R-AUT-19 | When a sign-in answer has `restored: true`, the app shows a dismissible notice on the first page after sign-in: "Your account was restored. Your schedule is paused; turn it back on in Settings." The flag is held in memory for that one page view only and is never stored. It is shown for password, verify-email and Google sign-in alike, and never after a token refresh or a reload |

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-AUT-1 | Two requests that both get a 401 at once cause exactly one call to `/auth/token/refresh`, and both replay with the new token |
| AC-AUT-2 | With two simulated tabs refreshing together, the second uses the refresh token the first stored, so no refresh token is sent twice |
| AC-AUT-3 | A replayed request that gets a second 401 signs the user out and goes to `/login` |
| AC-AUT-4 | A refresh that fails with a network error or 503 does not sign the user out; one that fails with 401 does and clears the stored token |
| AC-AUT-5 | Reloading with a stored refresh token shows a loading screen, refreshes, and lands on the page the user was on; the stored token is replaced by the new one |
| AC-AUT-6 | Clearing the refresh token in another tab signs this tab out |
| AC-AUT-7 | Visiting `/` signed out redirects to `/login`; signing in returns to `/`. Visiting `/login?next=https://evil.example` or `?next=//evil.example` ignores the value and goes to `/` |
| AC-AUT-8 | A signed-in visit to `/login` redirects to `/` |
| AC-AUT-9 | Registering with a weak password shows the server's field message under the password; a 409 shows "An account with this email already exists" with a link to sign in |
| AC-AUT-10 | A successful registration lands on `/verify-email` with the email shown, and the URL contains neither the email nor the password |
| AC-AUT-11 | A correct code signs the user in, shows the header with their name and lands on `/`; a wrong code shows the `invalid_otp` message and keeps the entered email |
| AC-AUT-12 | Reloading the verify page asks for the password as well as the code |
| AC-AUT-13 | "Resend code" is disabled with a countdown for 2 minutes after a send and calls `/auth/resend-otp` once per click |
| AC-AUT-14 | Login with wrong credentials shows one generic message and does not clear the email field |
| AC-AUT-15 | Login for an unverified account shows the verify prompt; following it sends a code and opens the verify page |
| AC-AUT-16 | A disabled account (403 other than `account_not_verified`) shows the disabled-account message and no verify prompt |
| AC-AUT-17 | "Continue with Google" navigates to the backend Google URL |
| AC-AUT-18 | `/auth/callback?code=abc` exchanges once (even under strict mode), signs in, removes `code` from the address bar and lands on `/` or the saved path |
| AC-AUT-19 | `/auth/callback?error=google_auth_failed` shows the mapped message with a link to `/login` and signs nobody in; an exchange failing with `invalid_login_code` shows its message |
| AC-AUT-20 | Forgot password: an unknown email shows the same confirmation as a known one; the right code advances to the new-password step; a wrong code shows `invalid_otp` |
| AC-AUT-21 | Resetting with mismatched confirmation shows an error without calling the backend; a valid reset goes to `/login` with a success notice and clears any stored refresh token |
| AC-AUT-22 | Sign out calls `/auth/logout` with the refresh token as the bearer, clears both tokens and lands on `/login`; it also signs out when that call fails |
| AC-AUT-23 | "Sign out of all devices" calls `/auth/logout/all` with the access token, then behaves like sign out |
| AC-AUT-24 | A 429 on any auth form shows the rate-limit message and disables submit for 30 seconds |
| AC-AUT-25 | Each auth form has labelled fields with the right `autocomplete`, moves focus to the first invalid field and exposes errors in a live region (checked with Testing Library queries and one axe check per page) |
| AC-AUT-26 | A test that spies on `console`, `history` and storage sees no token, code or password written anywhere except the single `localStorage` refresh key |
| AC-AUT-27 | Playwright, with the backend mocked: register -> verify -> home; login -> reload stays signed in -> sign out; Google callback -> home; forgot -> reset -> login |
| AC-AUT-28 | A sign-in answer with `restored: true` (password, verify-email and Google exchange) shows the notice once on `/`, with a link to the schedule settings; dismissing it, navigating away or reloading removes it |
| AC-AUT-29 | A sign-in answer with `restored: false` or no `restored` field shows no notice, and a token refresh never shows it |

## Check yourself (needs the real backend, not run in CI)

With the backend running and `BACKEND_CORS_ORIGINS=http://localhost:5173`,
`FRONTEND_CALLBACK_URL=http://localhost:5173/auth/callback`: register with a real email and read the
code from the mail; sign in with Google; reload; open two tabs and let the access token expire (set
`ACCESS_TOKEN_EXPIRY` low); sign out. The backend notes (G-130) say real Google sign-in and code
emails have never been tried, so expect to find backend issues here.

## Slices

See `docs/checklist.md`: F1.1 session store and refresh, F1.2 routing and guards, F1.3 register and
verify, F1.4 password login, F1.5 Google, F1.6 forgot and reset, F1.7 sign out, header and restore notice, F1.8 end to end.
