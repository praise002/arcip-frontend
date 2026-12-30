# Verification Report

**Scope:** the `HydrateFallback` fix and removing the hourly-limit note from the verify page (R-AUT-9 updated to match). Not a re-audit of the slices; the F2 to F7 report is in git history (`e46ad2c`).
**Date:** 2026-12-30
**Blockers:** 0 **Major:** 0 **Minor:** 2
**Verdict:** PASS
**Not verified:** how the loading screen looks to a person; the deployed site.

## Findings

| # | Severity | Location | Finding | Why it matters | Remediation |
|---|---|---|---|---|---|
| 1 | minor | `CompetitorsPage.test.tsx` | A test failed intermittently with the fix in place (once in a full run, once in 6 runs of the file) because the delete test ended while the list was loading. The old code passed 30 runs, so the fix may have made the timing problem show more. | Flaky CI. | Done: the delete test now waits for the list. 12 runs of the file and 2 full runs passed. |
| 2 | minor | bundle | Main chunk 547 kB (174 kB gzipped), over Vite's 500 kB warning. Present before this change. | Slightly slower first load. | Split vendor chunks. |

Security pass on the diff: no API data rendered, no new requests, tokens or links, and route guards unchanged. The loading screen uses `role="status"`.

## Requirement map

| ID | Requirement | Test that proves it | Status |
|---|---|---|---|
| none (bug fix) | A first load of a page that is still downloading shows the loading screen, with no `HydrateFallback` warning | `router.test.tsx` "shows the loading screen while the page is on its way" (failed before the fix) | Verified |
| AC-AUT-28 | Restored-account notice shows once and can be dismissed | `AppShell.test.tsx`, same assertions; it now waits for the notice | Verified |

## Commands run

```
npm run typecheck, lint, format:check   exit 0
npm test                                Test Files 34 passed (34), Tests 308 passed (308)
npm run build                           built; index chunk 547.18 kB (warning above 500 kB)
npm run e2e                             11 passed (19.1s)
```
