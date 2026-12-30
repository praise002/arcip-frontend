# Verification Report

**Scope:** F2 to F7 (products and competitors, research and reports, dashboard and alerts, settings, admin, polish), committed `c272b39` to `298a3d3`, plus a read-only check against the real backend at `localhost:8020`.
**Date:** 2026-12-30
**Blockers:** 0
**Major:** 1 (backend, found against the real server)
**Minor:** 7
**Verdict:** PASS for the frontend as built; one backend change is needed for admin plan changes.
**Not verified:** any flow that creates data or sends email on the real backend (register, verify, sign in, research, report); real Google sign-in; the emailed codes; how any page looks to a person (Playwright drove Chromium through sign-in, register, Google, reports, admin and two-tab refresh only). F2 to F7 had no per-slice mutation checks except those named below.

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | major | backend `src/middleware.py:58` | CORS `allow_methods` is `GET, POST, PATCH, DELETE`. The admin "Change plan" call is `PUT /admin/users/{id}/plan`. A real preflight for `PUT` from `http://localhost:5173` returns `400 Disallowed CORS method`. | In a browser the admin cannot change a user's plan. Every mocked test passes, so only the real server showed it. | Add `"PUT"` to `allow_methods` in the backend (one word), with a test. Not done: needs your go-ahead. |
| 2 | minor | backend Google start | `GET /api/v1/auth/google` answered 500, not a redirect. Probably Google settings or a network call to Google at start; I did not read `.env` or the backend logs. | Google sign-in cannot be tried until this works. Matches the backend notes that it has never been tried. | Check the backend logs; set the Google client values. |
| 3 | minor | `npm audit` | 1 moderate advisory (`minimatch` 11.0 to 11.0.24, a compile-time CPU issue) in the `shadcn` CLI, which is listed under `dependencies` but is not in the browser bundle. | No effect on users; noise in the audit. | Move `shadcn` to `devDependencies`; run `npm audit fix` and re-test. |
| 4 | minor | bundle | Main chunk 545 kB (174 kB gzipped), just over Vite's 500 kB warning. Markdown (160 kB), admin (20 kB) and Sentry load on demand. | Slightly slower first load. | Split vendor chunks, or raise the warning limit knowingly. |
| 5 | minor | `vercel.json` | The CSP `connect-src` still holds the placeholder `https://api.arcip.example`, and now also `https://*.ingest.sentry.io`. | Production cannot call the API until the real origin is set. | Set at deploy. |
| 6 | minor | tests | Pages load lazily, so tests wait up to 5 seconds (`asyncUtilTimeout`) for the first render of each page. A slow machine could still time out. | Possible flakiness. | Raise the wait or preload pages in test setup if it flakes. |
| 7 | minor | F1.3 to F1.5 carry-overs | Registration password stays in memory after leaving the verify page; the password hint cannot judge "easy to guess"; the F1 spec wording for password handling is out of date. | See earlier reports. | As listed there. |
| 8 | minor | process | F2 to F7 skipped per-slice specs, approvals and reports (plan decision F11). | Less traceability than F1. | This report is the one check for F2 to F7. |

## What the real backend confirmed

| Check | Result |
|---|---|
| CORS for `http://localhost:5173` | Allowed (`access-control-allow-origin` echoes it) |
| CORS for an unlisted origin | Refused (400) |
| Bad login | `{"status":"failure","message":"Invalid email or password","err_code":"invalid_email_or_password"}`, the shape the mocks use |
| Protected route without a token | `{"err_code":"unauthorized"}`, 401 shape as assumed |
| Admin route without a token | Same `unauthorized` |
| OpenAPI against the committed snapshot | Identical (`gen-api.mjs --check` against the live URL) |
| `PUT` preflight | Refused (finding 1) |
| Google start | 500 (finding 2) |

## Requirement map

| Area | What proves it | Status |
|---|---|---|
| Products (CRUD, limits, safe links) | `ProductsPage.test.tsx` (11 tests) | Verified with mocks |
| Competitors (add, polling while finding pages, sources, edit, delete) | `CompetitorsPage.test.tsx` (10 tests, fake timers for polling) | Verified with mocks |
| Research runs (trigger, polling, failed, plan refusal) | `Research.test.tsx` | Verified with mocks |
| Reports (search, paging, markdown safety, one-time rating, resend and its refusals) | `Reports.test.tsx`; `Markdown.test.tsx` (mutations: allowing images and a raw link both fail a test); `e2e/reports.spec.ts` (script and tracking image do nothing in Chromium) | Verified with mocks and in Chromium |
| Dashboard and alerts (independent sections, plain-text alerts, safe source link) | `DashboardAndAlerts.test.tsx` | Verified with mocks |
| Settings (profile, schedule incl. no weekday on daily, run-now, change password keeps session, export, delete with restore notice) | `Settings.test.tsx` (13 tests); the delete test found and fixed a lost sign-in notice | Verified with mocks |
| Two sessions never mix | `Admin.test.tsx` "admin requests carry only the admin token" (fails when the routing is removed); `e2e/admin.spec.ts` | Verified with mocks and in Chromium |
| Admin (users, actions needing a reason, logs, review, costs, audit) | `Admin.test.tsx` (18 tests) | Verified with mocks; plan change blocked by finding 1 |
| Optional monitoring | `monitoring.test.ts`, `ErrorBoundary.test.tsx` | Verified with mocks (Sentry itself mocked) |

## Commands run

- `npm run typecheck`, `lint`, `format:check`: exit 0
- `npm test`: 34 files, 307 tests passed
- `npm run build`: built; main chunk 545 kB
- `npm run e2e`: 11 passed
- `node scripts/gen-api.mjs --check`: exit 0, also against the live backend
- `npm audit --omit=dev`: 1 moderate (finding 3)
- Real-backend checks: CORS preflights, bad login, unauthenticated routes, Google start (table above); nothing was created or sent
