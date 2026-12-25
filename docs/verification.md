# Verification Report

**Scope:** Slice F0.2 (test tooling): R-SCF-4, R-SCF-5, AC-SCF-9 and the first half of AC-SCF-13, plus the uncommitted changes since F0.1.
**Date:** 2026-12-25
**Blockers:** 0
**Major:** 0
**Minor:** 4
**Verdict:** PASS
**Not verified:** CI (R-SCF-13 comes in F0.5), so Playwright browser installation on a clean machine is untested. The second half of AC-SCF-13 (not-found page) belongs to F0.4.

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `src/test/setup.ts`, `e2e/fixtures.ts` | The code that fails a test on an unmocked request is proved by temporary tests run during F0.2 (both failed as intended), but no committed test exercises the failing path; the committed tests cover recording and the no-network guarantee | A later edit could silently stop the failure | Accept, or add a Playwright/Vitest meta-test that runs a failing spec and expects failure |
| 2 | minor | `tsconfig.app.json` | `"node"` was added to `types` for the test files, so app code can reference Node APIs without a type error | Browser code could use `process` or `node:` modules unnoticed | Give `src/**/*.test.*` and `src/test/` their own tsconfig in F0.5 |
| 3 | minor | `e2e/smoke.spec.ts:11` | A `fetch(` call outside `src/lib/api/` | The F0.5 lint rule banning it must exempt tests | Exempt `**/*.test.*`, `src/test/` and `e2e/` when the rule is written |
| 4 | minor | `src/test/render.tsx`, `src/components/ui/button.tsx` | oxlint react-refresh warnings (0 errors). `renderWithProviders` wraps nothing yet | Noise; helper incomplete by design | F0.5 (ESLint); F0.3 and F1.2 add the query client and router |

Known, not counted: ESLint, Prettier and a11y lint rules, `format` and `gen:api` scripts, README, CI (F0.3 to F0.5).

Security pass: no `dangerouslySetInnerHTML`, `localStorage`, `console` or `eval` in `src`, `e2e` or configs. No secrets (scan clean). `.env`, `playwright-report` and `test-results` are ignored. `npm audit` (with and without dev dependencies): 0 vulnerabilities. No test reaches a real service: unit tests fail any unmocked request without letting it out (a permanent test starts a local server and sees 0 hits), and e2e aborts every request to the API origin, which nothing listens on. A bug found and fixed during the slice: MSW 3's `defaults.error()` only prints, so an unhandled request used to reach the real network.

## Requirement map

| ID | Requirement | Test or check that proves it | Status |
|---|---|---|---|
| R-SCF-4 | Vitest + Testing Library + jest-dom in jsdom; MSW in `src/test/` (server, handlers, `renderWithProviders`); an unmocked request fails the test | `render.test.tsx` (2), `App.test.tsx`, `msw.test.ts` (4); `vite.config.ts` uses jsdom and `src/test/setup.ts` | verified (finding 1 for the failing path) |
| R-SCF-5 | Playwright against the dev server with mocked API; one smoke test | `e2e/smoke.spec.ts` (2 tests) with `e2e/fixtures.ts` route guard and `playwright.config.ts` web server | verified |
| AC-SCF-9 | A unit test with no handler fails with a clear message | `msw.test.ts` "records a request with no handler" and "never lets a request ... reach a real server"; failing message shown in a temporary test | verified (finding 1) |
| AC-SCF-13 | Playwright loads `/` and sees the heading; a second test sees the not-found page | `smoke.spec.ts` "the app loads and shows its heading" | first half verified; second half moved to F0.4 |
| R-SCF-2 | npm scripts | `package.json` now has `dev build preview typecheck lint test e2e` (7 of 9) | partly (`format`, `gen:api` come later) |

## Commands run

```
$ npm run typecheck      -> exit 0
$ npm run lint           -> 0 errors, 2 warnings
$ npx vitest run         -> Test Files 5 passed (5), Tests 12 passed (12)
$ npm run e2e            -> 2 passed (6.2s)
$ npm run build          -> built in 712ms
$ npm audit              -> found 0 vulnerabilities
```
