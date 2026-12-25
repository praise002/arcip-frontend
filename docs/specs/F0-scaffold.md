# Spec F0: Scaffold

**Status:** Approved (2026-12-25).
**Depends on:** `docs/FRONTEND_PLAN.md` (decisions F1-F9)

## Goal

An empty but production-shaped app: it builds, type-checks, lints, runs unit and browser tests
against a mocked API, and has a typed client for the backend. No screens beyond a placeholder.

## Why

Every later milestone needs the same foundations. Settling them once, with tests that run without the
backend or Docker, keeps later specs about behaviour only.

## Out of scope

- Sign-in, routing guards and any real page (F1).
- The design system beyond the shadcn base and a neutral theme.
- Deployment to a real domain, Sentry and production environment values (F7).

## Requirements

| ID | Requirement |
|---|---|
| R-SCF-1 | Vite + React + TypeScript (`strict`, `noUncheckedIndexedAccess`) + Tailwind + shadcn/ui, with an `@/` import alias for `src/` |
| R-SCF-2 | npm scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `format`, `test`, `e2e`, `gen:api` |
| R-SCF-3 | `src/lib/env.ts` reads and validates `VITE_API_URL` (required, no trailing slash) with zod; a missing or bad value fails at startup with a readable message. `.env.example` lists every variable; `.env*` files other than the example are git-ignored |
| R-SCF-4 | Vitest + Testing Library + jest-dom run in jsdom, with MSW wired in `src/test/` (server, handlers, a `renderWithProviders` helper). A test that makes a request with no handler fails |
| R-SCF-5 | Playwright runs against the dev server with MSW service-worker or Playwright route mocks; one smoke test loads the app |
| R-SCF-6 | `npm run gen:api` writes `src/lib/api/schema.d.ts` from the backend OpenAPI (`OPENAPI_URL`, or a committed `openapi.json` snapshot when unset) using `openapi-typescript`; both files are committed |
| R-SCF-7 | `src/lib/api/client.ts` is the only code that calls `fetch`. It prefixes `VITE_API_URL/api/v1`, sends and parses JSON, unwraps `{status, message, data}`, returns `meta` for lists, and throws `ApiError {status, errCode, message, fieldErrors}` for `{status:"failure"}` bodies, 422 bodies (`errors` becomes `fieldErrors`) and non-JSON or network failures (`errCode` `network_error` / `bad_response`). It accepts an `AbortSignal`. It has a hook point for a bearer-token provider, unused until F1 |
| R-SCF-8 | `src/lib/api/errors.ts` maps `err_code` to user-facing text for every code the backend defines for auth and rate limiting; unknown codes fall back to the server message; a final fallback is a generic message |
| R-SCF-9 | `src/lib/query.ts` creates one TanStack Query client: no retry on 4xx, up to 2 retries otherwise, `refetchOnWindowFocus` on |
| R-SCF-10 | A global error boundary shows a recoverable error page; an unknown route shows a not-found page |
| R-SCF-11 | ESLint (typescript-eslint, react-hooks, jsx-a11y) bans `dangerouslySetInnerHTML` and any `fetch` call outside `src/lib/api/`; Prettier with the Tailwind plugin |
| R-SCF-12 | `vercel.json` rewrites every non-file path to `index.html` (SPA routing) and sets `Content-Security-Policy` (self scripts, no inline script, `connect-src` self plus the API origin), `X-Content-Type-Options`, `Referrer-Policy` and `frame-ancestors 'none'` |
| R-SCF-13 | GitHub Actions runs install, typecheck, lint, unit tests, build and e2e on every push and pull request |
| R-SCF-14 | `README.md` explains setup, the scripts, the backend settings the app needs (`BACKEND_CORS_ORIGINS`, `FRONTEND_CALLBACK_URL`) and how to refresh API types |

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-SCF-1 | `npm run typecheck`, `lint`, `test`, `build` and `e2e` all exit 0 on a clean checkout after `npm ci` |
| AC-SCF-2 | Starting the app without `VITE_API_URL`, or with `not a url`, shows the readable configuration error and no blank page |
| AC-SCF-3 | The client returns `data` and `meta` from a success body, and a list response keeps its `meta` |
| AC-SCF-4 | A `{status:"failure", message, err_code}` response throws an `ApiError` with that status, code and message |
| AC-SCF-5 | A 422 response throws an `ApiError` whose `fieldErrors` equals the body's `errors` |
| AC-SCF-6 | A network failure and a non-JSON 502 each throw an `ApiError` with `network_error` and `bad_response` |
| AC-SCF-7 | Aborting a request rejects without being reported as an `ApiError` |
| AC-SCF-8 | The error map returns the specified text for each known code, the server message for an unknown one, and the generic text when there is neither |
| AC-SCF-9 | A unit test with no MSW handler for its request fails with a clear message |
| AC-SCF-10 | ESLint fails a file that uses `dangerouslySetInnerHTML` or calls `fetch` outside `src/lib/api/` |
| AC-SCF-11 | A component that throws shows the error page with a "Try again" button; `/nope` shows the not-found page |
| AC-SCF-12 | `npm run gen:api` against the committed snapshot produces no diff in `schema.d.ts` |
| AC-SCF-13 | The Playwright smoke test loads `/` and sees the placeholder heading; a second test sees the not-found page for an unknown path |
| AC-SCF-14 | The CI workflow file passes `actionlint`, and its job list matches R-SCF-13 |

## Slices

See `docs/checklist.md`: F0.1 scaffold and config, F0.2 test tooling, F0.3 API client and errors, F0.4 app shell pages, F0.5 lint rules, CI and deployment config.
