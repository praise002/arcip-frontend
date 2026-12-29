# Verification Report

**Scope:** Slice F1.4 (password login). Uncommitted changes since `11a08ee`.
**Date:** 2026-12-29
**Blockers:** 0
**Major:** 0
**Minor:** 4
**Verdict:** PASS
**Not verified:** `npm audit --omit=dev` (the registry was unreachable: `getaddrinfo ENOTFOUND registry.npmjs.org`; the last clean run was at F1.3, with no dependency changes since); anything against the real backend (the real 401 and 403 answers, a real resend); a person using the form in a browser (Playwright drove Chromium through one wrong-then-right sign-in only).

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `LoginPage.tsx` | When an unverified account appears, focus stays where it was; it does not move to the "Verify your email" button or the message. The message is announced (`role="alert"`) but a keyboard user must tab to the button. | Slightly slower for keyboard and screen reader users. | Move focus to the button when it appears. |
| 2 | minor | `LoginPage.tsx` `onVerify` | If the person clears the password field after the prompt appears, the verify page gets an empty password and asks for it again. This works (an empty password counts as unknown) but no test covers it. | None found; relies on the verify page's check. | Add a test, or disable the button when the field is empty. |
| 3 | minor | login | The "Forgot password?" and Google controls are absent until F1.6 and F1.5. | A signed-out user has no recovery path yet. | Built in F1.5 and F1.6. |
| 4 | minor | carried over | Bundle 514 kB (164 kB gzipped); registration password lingers in memory after leaving the verify page; hint cannot judge "easy to guess"; spec wording for password handling; no `restored` notice yet (F1.7). | See the F1.3 report. | As listed there. |

## Requirement map

| ID | Requirement | Test that proves it | Status |
|---|---|---|---|
| R-AUT-10 | Login form; verify shortcut; disabled message; one generic message for wrong credentials | `LoginPage.test.tsx` (16 tests); `e2e/login.spec.ts` | Verified |
| AC-AUT-14 | Wrong credentials: one generic message, email kept | "AC-AUT-14: wrong credentials show one generic message and keep the email" (also checks the password clears, takes focus, no token stored); e2e wrong-then-right sign-in | Verified |
| AC-AUT-15 | Unverified account: prompt, sends a code, opens the verify page | "offers to verify, sends a code and opens the verify page" (checks one `resend-otp` call with the email, the password in memory and not in route state or URL, no password field on the verify page); "starts the resend countdown..."; "stays on the login page... when the code cannot be sent" | Verified |
| AC-AUT-16 | Disabled account: message, no verify prompt | "shows the disabled-account message and no verify prompt" (fails when the prompt is shown for every error) | Verified |
| R-AUT-15 / AC-AUT-24 | 429 shows the message and disables submit for 30 seconds | "shows the message and disables submit for 30 seconds" | Verified |
| R-AUT-16 / AC-AUT-25 | Labels, autocomplete, focus on first invalid field, live region, axe | autocomplete, focus-first-invalid (email, then password) and axe tests | Verified |
| R-AUT-7 | Sign-in returns to the saved page | "returns to the page the person was going to" | Verified |

## Commands run

- `npm run typecheck`: exit 0
- `npm run lint`: exit 0
- `npm run format:check`: clean
- `npm test`: 20 files, 172 tests passed
- `npm run build`: built in 663ms (chunk size warning, carried over)
- `npm run e2e`: 7 passed
- `node scripts/gen-api.mjs --check`: exit 0
- `npm audit --omit=dev`: could not run (network)
- Mutation checks in the implement run: showing the verify prompt for every error fails only the disabled-account test; keeping the password after wrong credentials fails only the wrong-credentials test.
- Security scan: no `dangerouslySetInnerHTML`, `eval`, `console` or storage use outside `session.ts`; the password is never in navigation state, the URL or storage; one `window.location.reload()` in `RouteError` (existing); no secrets.
