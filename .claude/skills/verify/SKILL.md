---
name: verify
description: Independently check whether ARCIP frontend work is really finished, for a slice, a spec, the uncommitted changes, or everything ticked so far. Maps each acceptance criterion to a real passing test, runs typecheck, lint and tests, does a front-end security and accessibility pass, and writes a severity-ranked report to docs/verification.md. Reports only; fixes nothing unless invoked with --fix. Use before committing, and when asked to verify, audit, or sign off.
argument-hint: '[slice id | spec | changes | all] [--fix]'
---

# verify: is it really done?

A ticked box means someone believed it was done. Check that the test exists, passes, and covers the claim. This skill **reports**; it does not repair.

## Rule zero: disclose deviations

Put `Process deviations this run: <none or list>` at the top of your reply. Deviations include reporting something verified without opening the test or running the command, auditing less than the stated scope, or writing any file other than `docs/verification.md` without `--fix`.

## 1. Scope

Default: ticked slices in `docs/checklist.md` plus uncommitted changes. State it in the report.

## 2. Map requirements to proof

Sources: `docs/specs/`, then `docs/FRONTEND_PLAN.md`, then the backend's schemas for contract questions. One row per acceptance criterion:

| ID  | Requirement | Test that proves it | Status |
| --- | ----------- | ------------------- | ------ |

Flag any requirement with no test and any ticked item with no proof.

## 3. Confirm the tests are real

Open each test. It must assert behaviour a user sees, not that a mock was called. Weak or missing means **not verified**. No test may reach the real backend.

## 4. Run it

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `npm run e2e` when flows changed. Paste output verbatim. Zero tests collected is a fail. Where the UI changed and a browser is available, exercise it; otherwise mark it `not verified`.

## 5. Review the diff and security

Read the diff for bugs. Then check: no `dangerouslySetInnerHTML` or unsanitised HTML from the API; no secrets or tokens in code, logs, URLs or `console`; tokens only in the auth store; admin and user sessions not mixed; routes guarded; every request goes through `src/lib/api/`; external links use `rel="noopener noreferrer"`; backend `source_url` values are checked for `http(s)` before being linked. Accessibility: labels on inputs, keyboard reachable controls, focus on first form error, visible focus, no colour-only status. Search changed files for secrets, printing only file and line.

## 6. Severity

| Severity  | Meaning                                                                 |
| --------- | ----------------------------------------------------------------------- |
| `blocker` | Exposed secret, XSS or auth hole, or the app, build or tests do not run |
| `major`   | A real defect or missed acceptance criterion a user would hit           |
| `minor`   | Style, naming, clarity                                                  |

## 7. Write `docs/verification.md`

Overwrite each run:

```markdown
# Verification Report

**Scope:** <...>
**Date:** <YYYY-MM-DD>
**Blockers:** <n> **Major:** <n> **Minor:** <n>
**Verdict:** <PASS if blockers is 0, otherwise FAIL>
**Not verified:** <none, or what and why>

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |

## Requirement map

## Commands run
```

## 8. --fix

Only with `--fix`: fix blockers and majors, re-run the proofs, update the report. Ask when a fix needs an unsettled decision.
