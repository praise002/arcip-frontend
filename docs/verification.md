# Verification Report

**Scope:** Slice F1.5 (Google sign-in). Uncommitted changes since `932e6c8`.
**Date:** 2026-12-29
**Blockers:** 0
**Major:** 0
**Minor:** 3
**Verdict:** PASS
**Not verified:** real Google or backend sign-in (the backend notes say it has never been tried); `npm audit` (registry unreachable; no dependency changes since the last clean run); a person using the pages.

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `returnPath.ts` | The saved return path lives in `sessionStorage` (`arcip.next`), the only storage besides the refresh token. It is a same-site path, checked on save and on read. | R-AUT-17 names tokens, codes and passwords, not paths; still, one more key. | Accepted; recorded here. |
| 2 | minor | `CallbackPage.tsx` | The once-only exchange guard cannot be proved in jsdom (StrictMode does not double-run the effect there). It is proved in Chromium: without the guard a second exchange request fires. | A future change that drops the guard is caught only by the e2e run. | Keep `e2e/google.spec.ts` in CI. |
| 3 | minor | carried over | Bundle size; no `restored` notice yet (F1.7); F1.3 and F1.4 minor items. | See earlier reports. | As listed there. |

## Requirement map

| ID | Requirement | Test that proves it | Status |
|---|---|---|---|
| R-AUT-11 / AC-AUT-17 | Link to the backend Google URL (login and register) | `LoginPage.test.tsx` Google tests; return-path save tests | Verified |
| AC-AUT-18 | Callback exchanges once, signs in, clears the code, lands on `/` or saved path | `CallbackPage.test.tsx`; `e2e/google.spec.ts` (full round trip, request counted; fails when the guard is removed) | Verified |
| AC-AUT-19 | `error=` and failed exchange show mapped messages, link back, nobody signed in | `CallbackPage.test.tsx` (google_auth_failed, forbidden, invalid_login_code, network, no params, no address-bar text shown, axe); e2e failed-Google case | Verified |

## Commands run

- `npm run typecheck`, `lint`, `format:check`: exit 0
- `npm test`: 22 files, 195 passed
- `npm run build`: built (chunk warning, carried over)
- `npm run e2e`: 9 passed
- `gen-api.mjs --check`: exit 0; `npm audit`: could not run (network)
- Mutation checks: removing the exchange guard fails only the Chromium test; skipping the address clean-up fails the invalid-code test.
- Security scan: no raw HTML, `eval` or `console`; storage use only in `session.ts` and `returnPath.ts`; no secrets.
