# Verification Report

**Scope:** Slice F0.4 (app shell pages): R-SCF-10, AC-SCF-11, and the second half of AC-SCF-13, plus the uncommitted changes since F0.3.
**Date:** 2026-12-25
**Blockers:** 0
**Major:** 0
**Minor:** 4
**Verdict:** PASS
**Not verified:** The pages were not seen in a real browser by a person (Playwright drove Chromium for the not-found page only). The `RouteError` "Try again" (a page reload) is not exercised. The error page for a failure in the providers in `main.tsx` does not exist.

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `src/components/ErrorBoundary.tsx`, `src/main.tsx` | A crash outside the router (the providers) has no boundary, and nothing reports a caught error | In production a caught error is silent until Sentry is added | Report from `componentDidCatch` and add an outer fallback in F7 |
| 2 | minor | `src/components/RouteError.tsx` | The retry is `window.location.reload()`; the loader test checks that the page renders, not that Try again reloads | The button on that path is unproven | Add a test with a spied `location.reload` when the layout gets real code |
| 3 | minor | `src/App.tsx` | The browser router is created when the module loads, so tests of `App` share one history | A second `App` test could start on the first one's address | Create it inside `main.tsx` or a factory when more `App` tests exist |
| 4 | minor | `src/routes/NotFound.tsx`, `src/components/ErrorPage.tsx` | Focus is not moved to the heading when a crash or not-found page replaces the content | Screen-reader users may not notice the change | Handle focus on route change in the F1 app shell |

Known, not counted: ESLint, Prettier, CI, Vercel config and README (F0.5); the Home page is a placeholder until F1.2.

Security pass: the error page never prints error text (a test throws "database password is hunter2" and checks it is not shown); no `dangerouslySetInnerHTML`, `localStorage` or `eval`. The only place an error's message is used is `errorMessage()`, which shows server text as React text. No secrets (scan clean). `npm audit`: 0 vulnerabilities. `gen:api --check` still passes. No new request code; tests reach no real service.

## Requirement map

| ID | Requirement | Test or check that proves it | Status |
|---|---|---|---|
| R-SCF-10 | A global error boundary shows a recoverable error page; an unknown route shows a not-found page | `router.test.tsx`: crash replaced by the page with "Try again"; recovers when the cause is gone; stays on the page when it is not; clears when the person follows the link home; a loader failure shows it too | verified (findings 1, 2) |
| AC-SCF-11 | A component that throws shows the error page with a "Try again" button; `/nope` shows the not-found page | the same tests, plus `/nope` and `/a/b/c` not-found tests with the link to `/` | verified |
| AC-SCF-13 (second half) | Playwright sees the not-found page for an unknown path | `e2e/not-found.spec.ts` (also follows the link home) | verified |
| Added | The error text is not shown | `router.test.tsx` "does not show the error text to the person" (two tests) | verified |

## Commands run

```
$ npm run typecheck                 -> exit 0
$ npm run lint                      -> 0 errors, 1 warning (shadcn button)
$ npx vitest run                    -> Test Files 10 passed (10), Tests 41 passed (41)
$ npm run e2e                       -> 3 passed (7.6s)
$ npm run build                     -> built in 1.38s
$ npm audit                         -> found 0 vulnerabilities
$ node scripts/gen-api.mjs --check  -> ok
```
