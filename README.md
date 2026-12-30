# ARCIP frontend

The web app for ARCIP, the Automated Research & Competitive Intelligence Platform. It is a
single-page app built with Vite, React, TypeScript and Tailwind, and it talks to the ARCIP backend
over its REST API.

The plan is in [docs/FRONTEND_PLAN.md](docs/FRONTEND_PLAN.md), the specs are in
[docs/specs/](docs/specs/) and progress is in [docs/checklist.md](docs/checklist.md).

## Set up

You need Node 22 or later (CI uses 24).

```bash
npm ci
cp .env.example .env     # then edit it
npm run dev              # http://localhost:5173
```

`.env` needs one setting. The app shows a configuration error page instead of starting if it is
missing or is not an http(s) URL.

| Variable          | Meaning                                                             | Example                             |
| ----------------- | ------------------------------------------------------------------- | ----------------------------------- |
| `VITE_API_URL`    | Origin of the backend, with no `/api`.                              | `http://localhost:8020`             |
| `VITE_SENTRY_DSN` | Optional. Turns on error reporting with Sentry. Empty keeps it off. | `https://key@o1.ingest.sentry.io/1` |

Only variables that start with `VITE_` reach the browser, and they are public. Never put a secret
in one. All reads go through `src/lib/env.ts`.

## Backend settings this app needs

Set these in the backend's environment, not here:

| Backend setting         | Value                                           | Why                                       |
| ----------------------- | ----------------------------------------------- | ----------------------------------------- |
| `BACKEND_CORS_ORIGINS`  | This app's origin, e.g. `http://localhost:5173` | The browser blocks API calls without it.  |
| `FRONTEND_CALLBACK_URL` | `<this app's origin>/auth/callback`             | Where Google sign-in sends the user back. |

For production, add the deployed origin to both. Several origins are comma separated.

## Scripts

| Command             | What it does                                                            |
| ------------------- | ----------------------------------------------------------------------- |
| `npm run dev`       | Start the dev server with hot reload.                                   |
| `npm run build`     | Typecheck, then build to `dist/`.                                       |
| `npm run preview`   | Serve the built app locally.                                            |
| `npm run typecheck` | Run `tsc -b` over app, e2e and tooling code.                            |
| `npm run lint`      | Run ESLint.                                                             |
| `npm run format`    | Format everything with Prettier. `format:check` only reports.           |
| `npm test`          | Unit and component tests (Vitest, Testing Library, MSW).                |
| `npm run e2e`       | Browser tests (Playwright). Run `npx playwright install chromium` once. |
| `npm run gen:api`   | Regenerate API types from `openapi.json`. See below.                    |

Tests never need the backend. MSW answers API calls in unit tests, and Playwright mocks the API
routes. A request that no test mocked fails the test.

## API types

Types in `src/lib/api/schema.d.ts` are generated from the backend's OpenAPI document, saved as
`openapi.json`. Both are committed.

```bash
# refresh the snapshot from a running backend, then regenerate the types
OPENAPI_URL=http://localhost:8020/api/v1/openapi.json npm run gen:api

# fail if the committed files are stale (CI runs this against the snapshot)
node scripts/gen-api.mjs --check
```

Do this whenever the backend's API changes, and commit both files.

## Rules the linter enforces

- No `dangerouslySetInnerHTML`. Content from the API is shown as text or as sanitised markdown.
- No `fetch` outside `src/lib/api/`. Call `api.get`, `api.post` and so on, so every request gets
  the auth header, the error handling and the response unwrapping.
- No `console` in app code.
- `jsx-a11y` and `react-hooks` rules from their recommended sets.

Tests, `e2e/` and `scripts/` are exempt from the `fetch` and `console` rules.

## Deploying

The app deploys to Vercel as a static site. [vercel.json](vercel.json) rewrites every path that is
not a file to `index.html`, so deep links work, and sets the security headers.

Before the first production deploy, set the API origin in the `connect-src` part of the
`Content-Security-Policy` header in `vercel.json`. It currently holds a placeholder,
`https://api.arcip.example`, and the browser blocks every API call until you replace it.
Also set `VITE_API_URL` in the Vercel project's environment variables.

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on every push and pull request:
install, API types check, typecheck, lint, format check, unit tests, build and e2e.
