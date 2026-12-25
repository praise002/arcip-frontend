# Verification Report

**Scope:** Slice F0.1 (scaffold and config): R-SCF-1, 2, 3 and AC-SCF-2, plus every uncommitted file in the repository (first commit).
**Date:** 2026-12-25
**Blockers:** 0
**Major:** 0
**Minor:** 4
**Verdict:** PASS
**Not verified:** Behaviour in a real browser (none available here): the dev server serves the app and its modules (HTTP 200), but the config-error screen was not seen rendering. `e2e`, `format` and `gen:api` scripts do not exist yet (later slices).

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `package.json` | R-SCF-2 lists `format`, `e2e` and `gen:api`; only `dev build preview typecheck lint test` exist | The requirement is not complete until F0.2, F0.3 and F0.5 | Expected: those slices add them. Tick R-SCF-2 only then |
| 2 | minor | `src/main.tsx` | The branch that shows `ConfigError` instead of `App` is untested. `parseEnv` and the component are tested separately | AC-SCF-2 is proved in two halves, not at the point a user hits it | Add a Testing Library render test of the bootstrap in F0.2 |
| 3 | minor | `README.md`, `public/favicon.svg` | Still the Vite template text and logo | Misleading docs | F0.5 rewrites the README (R-SCF-14) |
| 4 | minor | `src/components/ui/button.tsx:57` | oxlint warning (react-refresh) in generated shadcn code | Noise | F0.5 replaces oxlint with ESLint; tune the rule there |

Known, not counted: the plan's ESLint, Prettier and a11y rules arrive in F0.5.

Security pass: no `dangerouslySetInnerHTML`, `localStorage`, `console`, `eval` or `fetch` in `src`. No secrets in source, `index.html`, `components.json` or `.env.example` (only `http://localhost:8020`). `.env` and `.env.*` are ignored, `.env.example` is tracked. `npm audit --omit=dev`: 0 vulnerabilities. Only a `VITE_*` value is read, through `src/lib/env.ts`.

## Requirement map

| ID | Requirement | Test or check that proves it | Status |
|---|---|---|---|
| R-SCF-1 | Vite + React + TS (strict, `noUncheckedIndexedAccess`) + Tailwind + shadcn, `@/` alias | `npm run typecheck` and `build` pass; `tsconfig.app.json` sets both flags; tests import through `@/`; `components.json` and `ui/button.tsx` exist | verified |
| R-SCF-2 | npm scripts | `package.json` has 6 of 9 | partly (finding 1) |
| R-SCF-3 / AC-SCF-2 | `VITE_API_URL` validated, readable startup failure; `.env.example`; other `.env*` ignored | `env.test.ts` (missing, not a URL, wrong scheme, trailing slashes), `ConfigError.test.tsx` (message, `.env` hint, `role="alert"`); `git check-ignore` | verified in parts (finding 2); not seen in a browser |

## Commands run

```
$ npm run typecheck      -> exit 0, no output
$ npm run lint           -> 1 warning (button.tsx), 0 errors
$ npx vitest run         -> Test Files 2 passed (2), Tests 5 passed (5)
$ npm run build          -> built in 667ms
$ npm audit --omit=dev   -> found 0 vulnerabilities
```
