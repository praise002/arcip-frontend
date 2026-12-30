---
doc: checklist
---

# Build Checklist

Progress tracker read and updated by the `implement` and `verify` skills. Specs hold requirements and
acceptance criteria; `FRONTEND_PLAN.md` holds decisions.

| Spec | Approval |
|---|---|
| F0 Scaffold | approved 2026-12-25 |
| F1 Sign-in and sessions | approved 2026-12-25 |

Slice fields: **Covers** (requirements), **Proves** (acceptance criteria), **Proof** (command),
**Check yourself** (what to try in the browser).

## F0 Scaffold

- [x] **F0.1 Scaffold and config.** Covers R-SCF-1, 2, 3. Proves AC-SCF-2. Proof: `npm run typecheck && npm run build`. Check yourself: `npm run dev` without `VITE_API_URL` shows the configuration error.
- [x] **F0.2 Test tooling.** Covers R-SCF-4, 5. Proves AC-SCF-9 and the first half of AC-SCF-13 (the not-found test moves to F0.4, which builds that page). Proof: `npm test` and `npm run e2e`.
- [x] **F0.3 API client, errors and query client.** Covers R-SCF-6, 7, 8, 9. Proves AC-SCF-3 to 8, 12. Proof: `npx vitest run src/lib/api`.
- [x] **F0.4 App shell pages.** Covers R-SCF-10. Proves AC-SCF-11 and the second half of AC-SCF-13. Proof: `npx vitest run src/routes`. Check yourself: throw in a component and visit `/nope`.
- [x] **F0.5 Lint rules, CI and deploy config.** Covers R-SCF-11, 12, 13, 14. Proves AC-SCF-1, 10, 14. Proof: `npm run lint` on a file that breaks each rule, then the full set of scripts.

## F1 Sign-in and sessions

- [x] **F1.1 Session store and refresh.** Covers R-AUT-1 to 6, 17. Proves AC-AUT-1, 2, 4, 6, 26 and the session half of AC-AUT-3 and 5 (the redirect to `/login` and the loading screen move to F1.2). Proof: `npx vitest run src/lib/auth`.
- [x] **F1.2 Routing and guards.** Covers R-AUT-5, 7 and the UI half of R-AUT-3. Proves AC-AUT-3, 5, 7, 8. Proof: `npx vitest run src/routes src/lib/auth` and `npm run e2e`. Check yourself: visit `/` signed out. The home page stays a placeholder until F1.7 (R-AUT-14).
- [x] **F1.3 Register and verify email.** Covers R-AUT-8, 9, 15, 16 for these two forms. Proves AC-AUT-9, 10, 12, 13, 24, 25 and the sign-in half of AC-AUT-11 (the header with the user's name is F1.7). Proof: `npx vitest run src/features/auth` and `npm run e2e`. Check yourself: register against the real backend and read the code from the email.
- [x] **F1.4 Password login.** Covers R-AUT-10, and R-AUT-15 and 16 for this form. Proves AC-AUT-14 to 16, 24. Proof: `npx vitest run src/features/auth` and `npm run e2e`. Check yourself: sign in with a wrong password, then with an unverified account. The "Forgot password?" link comes with F1.6 and Google with F1.5.
- [x] **F1.5 Google sign-in.** Covers R-AUT-11. Proves AC-AUT-17 to 19. Proof: `npx vitest run src/features/auth` and `npm run e2e` (the once-only exchange is proved only in the browser run). Check yourself: set `FRONTEND_CALLBACK_URL` in the backend to `http://localhost:5173/auth/callback` and sign in with a real Google account; the backend notes say this has never been tried.
- [x] **F1.6** Forgot and reset password, one page with three steps. Done.
- [x] **F1.7** App shell, header with the user's name, sign out, sign out of all devices, restored-account notice. Done.
- [x] **F1.8** End to end: login, sign-out, register-verify, Google and two-tab refresh run in Chromium. The real-backend run is still to do.

## F2 Shell and onboarding (done in one batch, 2026-12-29)

- [x] Products: list, add, edit, delete with inline confirmation, plan-limit messages, usage meter.
- [x] Competitors: list, add (needs a product), detail with sources, discovery polling every 3 seconds while pending, find pages again, edit, delete.
- [x] Usage meter and getting-started checklist on the home page.
- [x] Shared kit: card, badge, page header, empty and error states, query boundary, pagination, inline confirm, select and textarea fields, safe external links.

## F3 Research and reports (done in one batch, 2026-12-29)

- [x] Run research from a competitor page, follow the job (polling every 2.5 seconds) to done or failed, link to the report.
- [x] Research page: every run with its status, polling while any is active.
- [x] Reports: list with debounced search and paging; report page with safe markdown, one-time rating, email-me resend and its refusals.
- [x] Report text is rendered as markdown only: no raw HTML, no images, links checked, headings shifted below the page's h1. Proved in jsdom and in Chromium (a script and a tracking image do nothing).

## F4 Dashboard and alerts, F5 Settings (done in one batch, 2026-12-29)

- [x] Dashboard: latest reports, recent alerts, recent research (polling while active), plan usage, getting-started list. Each section loads and fails on its own.
- [x] Alerts: list with paging, detail with plain-text content and a checked source link.
- [x] Settings: profile; schedule (on/off, weekly or daily, day, time, time zone, alerts, research every competitor now); change password (keeps this session on the new tokens); data export as JSON; account deletion with the restore notice carried to the sign-in page by the session.
- [x] The session now carries a sign-out notice, so the guard's own redirect to /login does not drop it.

## F6 Admin (done in one batch, 2026-12-29)

- [x] A second, separate session for the admin: its own storage key, refresh route and lock. The API client picks the session by route (`/admin/...`), so an admin and a user can be signed in at once without mixing tokens. Proved by a test that fails if the routing is removed, and in Chromium.
- [x] The admin area is a lazy chunk (18 kB) with its own provider, guards, sign-in and header.
- [x] Users: list with search and status filter; detail with change plan, disable and delete (each needs a reason), enable, cancel deletion, reset runs, sign out everywhere, send password reset.
- [x] Research logs with filters, review queue and report view (markdown, same safety as the app), costs by month and by user, audit logs for admin and user actions.

## F7 Polish and launch (code done 2026-12-29; launch steps need a deployment)

- [x] Every signed-in page is downloaded when first opened. The first load fell from 747 kB to 532 kB (167 kB gzipped); markdown (160 kB) and admin (20 kB) load on demand.
- [x] Optional Sentry reporting (off without a DSN), scrubbed, with crashed pages and failed routes reported.
- [x] Error pages, empty states, skip link, focus on route change, axe checks on every page.
- [ ] Production: set the API origin in the `connect-src` of `vercel.json` (it holds a placeholder), set `VITE_API_URL` and optionally `VITE_SENTRY_DSN` in Vercel, set `BACKEND_CORS_ORIGINS` and `FRONTEND_CALLBACK_URL` in the backend.
- [ ] One run against the real backend (register, verify, sign in, Google, research, report). Nothing here has run against it; all tests use mocks.

