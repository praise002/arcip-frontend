# Verification Report

**Scope:** Slice F1.2 (routing and guards). Uncommitted changes since `0835958`.
**Date:** 2026-12-25
**Blockers:** 0
**Major:** 0
**Minor:** 4
**Verdict:** PASS
**Not verified:** a person using the pages in a browser (Playwright drove Chromium for the sign-in redirect, reload and two-tab cases only); behaviour against the real backend (nothing calls it yet); the `/login?next=/login` loop, argued from the code but not run.

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `src/router.tsx` | Only `/login` exists in the public group. R-AUT-7 lists six public routes; the rest arrive with F1.3 to F1.6. `/auth/callback` must not sit under `PublicOnly`: the exchange signs the user in mid-page, and `PublicOnly` would redirect to `/` before the saved return path is used. | A callback inside `PublicOnly` would drop the user's saved page. | Build `/auth/callback` outside `PublicOnly` in F1.5. |
| 2 | minor | `guards.tsx` `RequireAuth` | Any sign-out, including the explicit menu action in F1.7, redirects to `/login?next=<current page>`. | Signing back in returns to the page they left, which may not be wanted after a deliberate sign-out. | Decide in F1.7; if not wanted, navigate to `/login` before clearing the session. |
| 3 | minor | route changes | Focus is not moved to the page heading when a guard redirects or a page changes. Carried over from the F0.4 report. | Screen reader users are not told the page changed. | Handle once in the F1.7 app shell. |
| 4 | minor | `redirect.ts` | `safeNext` allows a path such as `/login`. The result is harmless (a signed-in user at `/login` goes on to `/`) but is not tested. | None found. | Add a test if the guards change. |

## Requirement map

| ID | Requirement | Test that proves it | Status |
|---|---|---|---|
| R-AUT-7 / AC-AUT-7 | Signed-out visit to `/` goes to `/login` and returns after sign-in; deep link kept; unsafe `next` ignored | `guards.test.tsx`: "sends a signed-out visitor from / to /login", "returns to / after signing in", "remembers a deep link...", four `it.each` unsafe values (`https://evil.example`, `//evil.example`, `/\evil.example`, `javascript:alert(1)`); `redirect.test.ts` (11 unsafe inputs, safe paths, round trip) | Verified |
| AC-AUT-8 | Signed-in visit to `/login` goes to `/` | "sends a signed-in visitor from /login to /", "...to a safe next path" | Verified |
| R-AUT-3 / AC-AUT-3 (UI half) | Session ending goes to `/login` | "goes to /login when the session ends, and comes back..." | Verified |
| R-AUT-5 / AC-AUT-5 | Reload with a stored token: loading screen, refresh, same page, token replaced | `guards.test.tsx` "shows a loading screen, refreshes, then lands on the same page"; "also waits on the public pages"; "goes to /login... when refused"; "offers a retry when the server cannot be reached"; "refreshes once even when the app renders twice"; `e2e/session.spec.ts` "reloading with a stored token..." | Verified |
| R-AUT-2 (real lock) | Two tabs never reuse a refresh token | `e2e/session.spec.ts` two-tab test in Chromium with the real Web Locks API; fails when the lock is bypassed | Verified |
| R-AUT-7 (public list) | Six public routes | Only `/login` so far | Partly (by design, F1.3 to F1.6) |
| R-AUT-14 | Placeholder home | Home page unchanged | Deferred to F1.7 |

## Commands run

- `npm run typecheck`: exit 0
- `npm run lint`: exit 0
- `npm run format:check`: clean
- `npm test`: 15 files, 114 tests passed
- `npm run build`: built in 1.06s
- `npm run e2e`: 5 passed
- `npm audit --omit=dev`: 0 vulnerabilities
- `node scripts/gen-api.mjs --check`: exit 0
- Mutation check in the implement run: bypassing the real lock fails the two-tab e2e test.
- Security scan: no `dangerouslySetInnerHTML`, `eval`, `console` or storage use outside `session.ts`; the redirect target is built only from `safeNext` or the visitor's own location; one `window.location.reload()` in `RouteError` (existing); no secrets.
