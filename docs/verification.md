# Verification Report

**Scope:** Slice F1.1 (session store and refresh). Uncommitted changes since `17ac0e3`.
**Date:** 2026-12-25
**Blockers:** 0
**Major:** 0
**Minor:** 5
**Verdict:** PASS
**Not verified:** the real browser Web Locks API (jsdom has none; tests use a fake lock with the same queueing rules, and the real wrapper is a four-line adapter no test runs); behaviour in a real browser with two tabs; the UI halves of AC-AUT-3 (redirect to `/login`) and AC-AUT-5 (loading screen), which belong to F1.2.

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `src/lib/auth/session.ts` `browserLocks` | The real `navigator.locks` adapter is never executed by a test. | If it misbehaves, tabs could refresh at once and one would be logged out. | Add a Playwright test with two pages in one context once a page uses the session (F1.2), or at least one call in e2e. |
| 2 | minor | `src/lib/api/client.ts` `noRefresh` | No committed test for a refresh call that is itself refused while the client is connected. I ran a throwaway test: one refresh call, signed out, no loop. | Without `noRefresh` this path would wait on itself forever. | Add that test to `session.test.ts`. |
| 3 | minor | `session.ts` `restore` | After `unreachable` nothing retries. | A person who loads the app offline has to reload by hand. | F1.2 shows a retry button on that state. |
| 4 | minor | `session.ts` `onStorage` | If a refresh is in flight when another tab signs out, it could write a new token back. The backend has revoked the old one, so that refresh answers 401 and ends the session again. | Self-correcting, but relies on the backend. | None needed. |
| 5 | minor | `session.ts` `signOut` | It clears local state only; calling `POST /auth/logout` is F1.7. | Until then a signed-out token stays valid server-side. | F1.7. |

## Requirement map

| ID | Requirement | Test that proves it | Status |
|---|---|---|---|
| R-AUT-1 | Access token in memory, refresh token under one key | `session.test.ts` "keeps the access token in memory and the refresh token under one key"; sign out clears both | Verified |
| R-AUT-2 / AC-AUT-2 | Single-flight, serialised across tabs, fresh read inside the lock | "two tabs refreshing together never send the same refresh token twice" (fails when the lock is removed) | Verified (fake lock) |
| AC-AUT-1 | Two 401s cause one refresh, both replay | "two requests that both get a 401 cause one refresh and both replay" (fails when single-flight is removed) | Verified |
| R-AUT-3 | Refresh once, replay once, second 401 signs out | "replays once...", "a second 401 after the replay signs the user out", "does not refresh for a 401 that is not about the token" | Verified |
| AC-AUT-3 | Second 401 signs out and goes to `/login` | Session half proven; redirect is F1.2 | Partly (by design) |
| R-AUT-4 / AC-AUT-4 | Only a 401 on refresh signs out | network error, 503 keep the session; 401 clears; "surfaces a network failure during refresh without signing out" | Verified |
| R-AUT-5 / AC-AUT-5 | Restore on start | "restoring until the refresh finishes, then replaces the token"; rejected token; network failure gives `unreachable` | Session half verified; loading screen is F1.2 |
| R-AUT-6 / AC-AUT-6 | Another tab clearing the key signs this tab out | three `storage` event tests (cleared, rotated, other key) | Verified |
| R-AUT-17 / AC-AUT-26 | No token in console, history, other storage | "writes no token to the console, history or any other storage" (spies on console, `pushState`, `replaceState`, `setItem`; checks `sessionStorage` and cookies) | Verified |

## Commands run

- `npm run typecheck`: exit 0
- `npm run lint`: exit 0
- `npm run format:check`: clean
- `npm test`: 13 files, 77 tests passed
- `npm run build`: built in 1.04s
- `npm run e2e`: 3 passed
- `npm audit --omit=dev`: 0 vulnerabilities
- `node scripts/gen-api.mjs --check`: exit 0
- Mutation checks (this slice's implement run): removing the lock fails only AC-AUT-2; removing single-flight fails only AC-AUT-1.
- Throwaway test for finding 2: passed, then deleted.
- Security scan: `localStorage` and the `Authorization` header are used only in `session.ts` and `client.ts`; no `dangerouslySetInnerHTML`, `eval` or `console` in app code; no secrets.
