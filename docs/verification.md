# Verification Report

**Scope:** Slice F1.3 (register and verify email). Uncommitted changes since `f54e08b`.
**Date:** 2026-12-29
**Blockers:** 0
**Major:** 0
**Minor:** 6
**Verdict:** PASS
**Not verified:** anything against the real backend (the emailed code, the real 409 and 429 answers, a real 422 on the verify form); a person using the forms in a browser (Playwright drove Chromium through register, reload and verify only); screen reader behaviour beyond what axe and Testing Library queries can show.

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `VerifyEmailPage.tsx` `report` | A 422 on the verify form is keyed `otp` by the backend (field `otp` is an integer of at least 100000, so a code that starts with 0 is a 422, not `invalid_otp`). The page looks for `code`, finds nothing, and shows the generic "Some fields need attention." The unit test for a wrong code mocks `invalid_otp` with `000000`, which the real server answers differently. | A person who mistypes a leading 0 sees a vague message instead of "That code is wrong". | Map the server's `otp` field to the `code` field, and add a test for a 422 on `otp`. |
| 2 | minor | build | The bundle is 514 kB (164 kB gzipped), past Vite's 500 kB warning. | Slower first load. | Split routes lazily (admin is already planned to be lazy). |
| 3 | minor | `pending.ts` | The registration password stays in memory until success or the next registration, including if the person leaves the verify page without a reload. | A longer life in memory than needed; not readable by other sites. | Clear it when the verify page is left for good; avoid doing it on a strict-mode remount. |
| 4 | minor | `RegisterPage.tsx` | The client rules mirror the backend's (length, case, digit, symbol) but not its "easy to guess" check, so a password can pass the hint and be refused. | Expected; the server message is then shown under the field. | None; revisit if a strength meter is wanted. |
| 5 | minor | spec deviation | R-AUT-8 says the password goes in router state; I used memory because the browser keeps router state across a reload. | AC-AUT-12 and the "never in storage" rule need it. | Update the F1 spec wording to match. |
| 6 | minor | tests | No mutation check was run this slice (carried from the implement run). | A passing test might not be able to fail. | Run one on the password-handling tests before F1.4. |

## Requirement map

| ID | Requirement | Test that proves it | Status |
|---|---|---|---|
| R-AUT-8 | Registration form with live rules, field errors, success goes to `/verify-email` | `RegisterPage.test.tsx` (form, rules list, validation, server errors, success); `e2e/register.spec.ts` | Verified |
| AC-AUT-9 | Weak password shows the server's field message; 409 offers sign in | "shows the server message under the password, without its prefix"; "a 409 says the account exists and links to sign in" | Verified |
| AC-AUT-10 | Lands on `/verify-email`, email shown, no secret in the URL | "lands on /verify-email with the email shown and nothing secret in the URL"; "keeps the password out of history state, storage and the page"; e2e checks `history.state` | Verified |
| R-AUT-9 | Code input, resend with 2-minute countdown and hourly note | `VerifyEmailPage.test.tsx` (numeric field, paste, countdown, from send time, once per click, 429) | Verified |
| AC-AUT-11 | Correct code signs in and lands on `/`; wrong code keeps the email | "a correct code signs the user in and lands on /"; "a wrong code shows the invalid_otp message and keeps the email" | Sign-in half verified; the header with the name is F1.7 |
| AC-AUT-12 | Reload asks for the password as well | "after a reload it asks for the password as well as the code"; e2e reloads the page | Verified |
| AC-AUT-13 | Resend disabled with countdown, one call per click | "calls resend once per click, then waits 2 minutes again" | Verified |
| R-AUT-15 / AC-AUT-24 | 429 shows the message and disables submit for 30 seconds | register: "shows the message and disables submit for 30 seconds"; verify and resend 429 tests | Verified |
| R-AUT-16 / AC-AUT-25 | Labels, autocomplete, focus on first invalid field, live region, axe | autocomplete and focus tests on both pages; axe check on each page | Verified |

## Commands run

- `npm run typecheck`: exit 0
- `npm run lint`: exit 0
- `npm run format:check`: clean
- `npm test`: 19 files, 155 tests passed
- `npm run build`: built in 925ms (chunk size warning, finding 2)
- `npm run e2e`: 6 passed
- `npm audit --omit=dev`: 0 vulnerabilities
- `node scripts/gen-api.mjs --check`: exit 0
- Security scan: no `dangerouslySetInnerHTML`, `eval`, `console` or storage use outside `session.ts`; no password in navigation, URL or storage; one `window.location.reload()` in `RouteError` (existing); no secrets.
