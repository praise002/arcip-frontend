# ARCIP Frontend Plan

Web app for the ARCIP backend (`../Automated Research & Competitive Intelligence Platform`, API at
`/api/v1`). The backend has no UI; this repository is the only one. The backend's `DESIGN_SPEC.md`
lists 7 pages. The API has grown past that (products, plan limits, password sign-in, data rights,
admin user management), so this plan covers what the API serves today.

## Decisions (settled unless marked)

| # | Decision | Choice | Why |
|---|---|---|---|
| F1 | Framework | **Vite + React + TypeScript + Tailwind**, React Router, deployed as a static site on Vercel | Your choice. Backend default `FRONTEND_HOST` is `localhost:5173` |
| F2 | Tokens | Access token **in memory**; refresh token in `localStorage`; one **single-flight refresh** guarded by the Web Locks API so tabs never use the single-use refresh token twice | The API returns `{access, refresh}` in JSON and each refresh token works once. Trade-off: `localStorage` is readable by XSS, so no raw HTML is ever rendered (F6) and a strict CSP is set |
| F3 | Server state | TanStack Query | Polling job status, mutations, invalidation |
| F4 | API client | Types generated from the backend OpenAPI (`openapi-typescript`) plus one small typed `fetch` wrapper | No hand-copied types |
| F5 | Forms | react-hook-form + zod; server 422 `errors` map onto fields | Backend returns `errors: {field: message}` |
| F6 | Report rendering | `react-markdown`, no raw HTML | Reports are markdown with fixed headings (Executive Summary, SWOT, Trends) |
| F7 | Tests | Vitest + Testing Library; Playwright against MSW mocks in CI | Backend needs Docker; frontend must not |
| F8 | UI kit | shadcn/ui (works with Vite) on a neutral theme; no reference design | You have none; revisit after F2 |
| F9 | Admin | Same app, separate area: `/admin/login`, own tokens, own refresh/logout, under a lazy-loaded route group | Admin is a separate table with its own `/admin/auth/*`; no profile flag needed |
| F11 | Process, F2 to F7 | Built in larger batches with no per-slice spec, approval or report; one full check run (typecheck, lint, format, unit, build, e2e) before each commit | You asked for speed after F1. The F1 slices followed the full spec, verify and commit cycle |
| F12 | Two sessions | The app has two independent sessions, a person's and the admin's, chosen by route (`/admin/...`). Each has its own storage key, refresh route and lock | Admin is a different account in a different table. A test proves admin requests never carry the user's token |
| F13 | Google return path | The page the person was going to is kept in `sessionStorage` (`arcip.next`) across the Google round trip, as a checked same-site path | Google leaves the app; the path is not a secret |
| F14 | Registration password | Kept in a module variable, never in router state | The browser keeps router state across a reload, which would defeat "ask for the password again" |
| F15 | Error reporting | Optional Sentry, off unless `VITE_SENTRY_DSN` is set, loaded only then, scrubbed of cookies, headers, bodies and query strings | A one-time sign-in code can sit in an address |
| F10 | TypeScript version | Pinned to **5.9**, not 7 | TypeScript 7 ships no JavaScript compiler API. `openapi-typescript` (F0.3) and `typescript-eslint` (F0.5) need it, so they fail on 7. Revisit when both support 7 |

Backend changes needed: set `BACKEND_CORS_ORIGINS` to the frontend origins (`http://localhost:5173`
now, the production domain later) and `FRONTEND_CALLBACK_URL` to `<frontend>/auth/callback`.

## Backend facts the design depends on

- **Envelope:** success `{status, message, data}`; lists add `meta {total, limit, offset}` (limit 1-100,
  default 20). Errors `{status: "failure", message, err_code}`; 422 adds `errors {field: message}`.
- **Auth:** email + password (register -> emailed 6-digit code -> verify), Google (browser redirect to
  `GET /auth/google`, returns to `FRONTEND_CALLBACK_URL?code=...&is_new=...` or `?error=...`, then
  `POST /auth/token/exchange`), forgot/reset password by code, change password (returns new tokens),
  `token/refresh`, `logout`, `logout/all`. Refresh tokens are single-use. Rate limit: 20 requests a
  minute per route group (429 `rate_limit_exceeded`).
- **Admin sign-in is separate:** `POST /admin/auth/login`. All `/admin/*` routes need a superuser.
- **IDs are UUIDs** in every response and URL. Another user's resource is a 404.
- **Research is asynchronous.** `POST /research/trigger` returns a `job_id`; read `GET /research/jobs/{id}`
  (`pending -> running -> completed | failed | cancelled`). No push channel, so the UI polls.
- **Plan limits:** `GET /profile/usage` gives products, competitors and runs used and allowed, with
  `resets_at`. Free plan run limit is 10 a day.
- **Discovery:** a new competitor goes through `pending -> discovering -> ready | failed`; research is
  refused until `ready` (`competitor_not_ready`).

### Backend notes

- Admin and user sessions are separate (own tables, own `/admin/auth/{login,refresh,logout,logout-all,change-password}`).
  There is no "who am I" admin endpoint, so the admin UI stores the email it signed in with.
- Access-token lifetime is not documented; refresh on `401` (`access_token_required` / `invalid_token`), not on a timer.
- Google sign-in redirects the browser, so `FRONTEND_CALLBACK_URL` and CORS must match the real origins.

## Routes

| Route | Backend | Notes |
|---|---|---|
| `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | `auth/*` | Google button and password form on one page |
| `/auth/callback` | `auth/token/exchange` | Reads `code` / `error`; routes new users to onboarding |
| `/onboarding` | `products`, `competitors` | Add your product, then the first competitor |
| `/` (dashboard) | competitors, reports, alerts, usage | Competitors with discovery state, latest reports, latest alerts, "Research now", runs left today |
| `/competitors`, `/competitors/[id]` | `competitors/*`, `research/*` | Add, edit, delete; discovered sources; trigger research; job progress |
| `/products` | `products/*` | Edit and delete; a product with competitors cannot be deleted (`product_has_competitors`) |
| `/reports`, `/reports/[id]` | `reports/*` | Search (`q` supports phrases, `or`, `-word`); markdown view; 1-5 star rating and comment; delivery status; resend by email |
| `/alerts`, `/alerts/[id]` | `alerts/*` | Signal type (pricing, feature, news, social), source link, competitor |
| `/settings/profile` | `profile` | Name, company, plan |
| `/settings/schedule` | `schedule/*` | Daily or weekly, day, time, time zone, pause, alerts on/off, run now |
| `/settings/security` | `auth/change-password`, `logout/all` | |
| `/settings/data` | `profile/export`, `DELETE profile` | Export as JSON; delete account with the 30-day restore notice |
| `/admin/login` | `admin/auth/*` | Separate form and session |
| `/admin/logs` | `admin/logs` | Filters: status, type, competitor, dates; cost columns |
| `/admin/review` | `admin/reports/review*` | Low-score and low-rating reports |
| `/admin/users`, `/admin/users/[id]` | `admin/users*` | Disable/enable, revoke sessions, password reset, plan, reset runs, delete/cancel deletion; every action asks for a reason |
| `/admin/costs`, `/admin/audit` | `admin/costs*`, `admin/audit-log`, `admin/user-audit-log` | Monthly cost chart, per-user cost, audit tables |

## Architecture

```
src/
  main.tsx, router.tsx     React Router; route groups: public, app (user), admin (lazy)
  lib/api/                 generated types, fetch wrapper, error mapping (err_code -> message)
  lib/auth/                token store, single-flight refresh (Web Locks), user and admin sessions
  lib/polling.ts           job-status hook with backoff, stops on a terminal status
  features/<domain>/       queries, mutations, components, schemas (competitors, reports, ...)
  components/ui/           shadcn primitives
```

The API wrapper adds the bearer token, retries a request once after a refresh on 401, and signs the
user out when the refresh fails. User and admin sessions use separate stores and wrappers.

Rules: one query-key factory per feature; no component calls `fetch` directly; every mutation
invalidates its list and its detail; error handling is one function that turns `err_code` into a
message and a toast or a field error.

## Behaviour that needs care

- **Job progress:** poll every 3 s, back off to 10 s, stop on `completed` / `failed` / `cancelled`,
  pause when the tab is hidden. On `completed`, link to the new report; on `failed`, say so and offer a
  retry (the run counts against the daily limit; show `runs_remaining` before the click).
- **Discovery state:** poll a competitor while `pending` / `discovering`; disable "Research" until
  `ready`; on `failed` show `site_forbids_discovery` / `unsafe_url` messages and let the user edit the URL.
- **Limits:** disable add buttons at `products_allowed` / `competitors_allowed` and explain, instead of
  waiting for `*_limit_reached`.
- **Report delivery:** badge for `sent` / `pending` / `not_sent`; "Resend" only when allowed
  (`report_not_resendable` otherwise).
- **Feedback:** one rating per report (`feedback_already_exists` becomes a read-only display).
- **Account restore:** signing in during the 30-day window restores the account; show a banner when
  deletion is pending.
- **Time zones:** schedule time is local to the chosen IANA zone; default to the browser's zone.
- **Empty and failed states** for every list; skeletons, not spinners, for first load.
- **Accessibility:** keyboard-complete forms, focus on first error, semantic headings in reports.

## Milestones

| # | Milestone | Done when |
|---|---|---|
| F0 | Scaffold | Vite + React + TS + Tailwind + shadcn; lint, typecheck, Vitest, Playwright and CI; OpenAPI type generation script; `.env.example`; builds as a static site |
| F1 | Auth | Register -> verify -> sign in; Google sign-in; forgot/reset; token store and single-flight refresh; logout; route protection. Tested against MSW and once against the real backend |
| F2 | Shell and onboarding | Layout, navigation, profile, usage meter; add product and first competitor; discovery polling |
| F3 | Research and reports | Trigger, job progress, report list and search, report view, rating, resend |
| F4 | Dashboard and alerts | Dashboard aggregates; alerts list and detail |
| F5 | Settings | Schedule, security, data export, account deletion |
| F6 | Admin | Logs, review queue, users, costs, audit (separate admin session) |
| F7 | Polish and launch | Accessibility pass, error pages, empty states, performance, Sentry, production env, domain, backend CORS and callback URL set |

Each milestone follows the backend's workflow: a short spec with acceptance criteria, approval, then
slice-by-slice build with tests, then a check before commit. Specs live in `docs/specs/`, progress in
`docs/checklist.md`.

## Testing

- Unit: error mapping, polling hook, schedule form, query-string building for report search.
- Component: forms show server field errors; limit states disable buttons.
- E2E (Playwright, MSW): sign in, add competitor, run research to completion, rate the report, change
  the schedule, admin disables a user.
- Contract: a CI job regenerates the OpenAPI types from the backend and fails on drift.
- One manual end-to-end run against the real backend per milestone (Google sign-in and real email
  codes have never been tried on the backend; see its G-130).

## Out of scope for now

Billing and plan upgrades (the backend has `free` / `paid` set by an admin only), team accounts,
real-time push, mobile apps, dark mode (planned after F7), i18n.

## Open questions

1. Production domain and backend URL (not deployed yet), needed only at F7. `vercel.json` holds a placeholder API origin (`https://api.arcip.example`) in its CSP `connect-src`; replace it before the first production deploy.
2. Neutral theme is assumed; say so if you want a brand colour or logo.
