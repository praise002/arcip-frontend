# Verification Report

**Scope:** Slice F0.5 (lint rules, CI and deploy config), the last F0 slice. Uncommitted changes since `e7f043a`.
**Date:** 2026-12-25
**Blockers:** 0
**Major:** 0
**Minor:** 5
**Verdict:** PASS
**Not verified:** the CI workflow has never run on GitHub (only `actionlint` and the same commands locally); the Playwright browser install step on a clean runner; the CSP and rewrite against a real Vercel deployment (checked only by parsing `vercel.json`).

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `vercel.json` CSP `connect-src` | Holds the placeholder `https://api.arcip.example`. | A production build cannot call the API until it is replaced. | Replace at F7 when the backend URL exists. Recorded in README and plan open questions. |
| 2 | minor | `vercel.json` CSP `style-src` | Allows `'unsafe-inline'` for styles. | Tailwind and the UI library set inline style attributes. Scripts stay strict. | Revisit if the UI library can run without inline styles. |
| 3 | minor | `eslint.config.js` | The `fetch` ban matches `fetch(...)` and `window/globalThis/self.fetch(...)`. It does not catch an alias such as `const f = fetch`. | Someone could bypass the rule deliberately. | Accept: the rule stops accidents. Code review covers deliberate bypasses. |
| 4 | minor | CI | `actionlint` is not a CI step. AC-SCF-14 was proven by a one-off local run. | A later workflow edit could break without notice. | Add an `actionlint` step when the workflow grows. |
| 5 | minor | `package.json` | ESLint pinned to 9 because `eslint-plugin-jsx-a11y` does not support 10; TypeScript pinned to 5.9 (F10). | Two tools held back. | Revisit both pins together when the plugins catch up. |

## Requirement map

| ID | Requirement | Test that proves it | Status |
|---|---|---|---|
| R-SCF-11 / AC-SCF-10 | Lint bans `dangerouslySetInnerHTML` and `fetch` outside `src/lib/api/`; Prettier with Tailwind plugin | `src/lint.test.ts` (8 tests, run ESLint on code that breaks each rule, plus allowed locations); `npm run format:check` | Verified |
| R-SCF-12 | `vercel.json` rewrite and security headers | `src/deploy-config.test.ts` (rewrite matches routes, not files; CSP directives; other headers) | Verified (parsed, not deployed) |
| R-SCF-13 | CI runs install, typecheck, lint, test, build, e2e | `src/deploy-config.test.ts` (triggers, each command, browser install before e2e) | Verified (not run on GitHub) |
| AC-SCF-14 | Workflow passes `actionlint`, job list matches R-SCF-13 | `actionlint` exit 0; also caught 2 planted errors in a bad file | Verified |
| R-SCF-14 | README covers setup, scripts, backend settings, API types | Read against the code: `BACKEND_CORS_ORIGINS`, `FRONTEND_CALLBACK_URL` exist in the backend `config.py` | Verified by reading |
| AC-SCF-1 | All scripts exit 0 on a clean checkout after `npm ci` | Ran in a fresh copy without `.env`: all passed | Verified |

## Commands run

- `npm run typecheck`: exit 0
- `npm run lint`: exit 0, no warnings
- `npm run format:check`: all files formatted
- `npm test`: 12 files, 57 tests passed
- `npm run build`: built in 3.21s
- `npm run e2e`: 3 passed
- `npm audit --omit=dev`: 0 vulnerabilities
- `node scripts/gen-api.mjs --check`: exit 0
- `actionlint .github/workflows/ci.yml`: exit 0
- Security scan: no `dangerouslySetInnerHTML`, `localStorage`, `eval` in app code; the only `console` is in `scripts/gen-api.mjs` (exempt by rule); no secrets; `.env` is ignored.
