---
name: implement
description: Implement exactly one slice from docs/checklist.md for the ARCIP frontend, test-first - write the failing test from the slice's acceptance criterion, then the minimal code to pass it, prove it with real pasted command output, and tick the checklist. Refuses to write feature code for a spec that is not approved. Use when asked to implement, build, code, or continue a slice or spec ("build slice F1.2", "go", "what's next?").
argument-hint: '[slice id, e.g. F1.2]'
---

# implement: one slice, test first, proven

## Rule zero: disclose deviations

If you depart from this process, say so **at the top of your reply** under `Process deviations this run`. If none, write `Process deviations this run: none.`

## 1. Read the state, every run

Read `docs/checklist.md`, the slice's spec in `docs/specs/`, and `docs/FRONTEND_PLAN.md`. Files win over memory.

- `docs/checklist.md` missing: stop and say so.
- The spec is not marked approved: stop and ask. Write no code.
- No spec for the milestone yet: write the spec and its slices, ask for approval, stop.

## 2. Pick and announce one slice

The one named, otherwise the first unchecked. Say if a dependency is unticked. Announce: slice, acceptance criteria, what you will build, and the **exact proof command**. One slice per run.

## 3. Read the context

The cited requirements, the backend schema or route the slice calls (read the backend's `schemas.py` or OpenAPI, do not guess), and the code touched. Load the `react-frontend-style` skill before writing code.

## 4. Write the failing test first

Name it for the behaviour. Component tests use Testing Library and query by role and label; flows use Playwright with MSW handlers shaped like the real envelope and error codes. Run it and confirm it fails for the expected reason. Tests never call the real backend.

## 5. Minimal implementation

Enough to pass. No library the plan did not agree on. If the spec leaves something open, ask and record the answer in `docs/FRONTEND_PLAN.md`.

## 6. Prove it

Paste output verbatim. Never tick on inspection.

| Proof              | Command                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| The slice's tests  | `npx vitest run <paths>` or `npx playwright test <file>`                                       |
| Types              | `npm run typecheck`                                                                            |
| Lint               | `npm run lint`                                                                                 |
| Nothing else broke | `npm test`                                                                                     |
| UI slices          | Start `npm run dev`, use the feature in a browser, and say what you saw. If you cannot, say so |

Zero tests collected is a fail. A command that cannot run leaves the slice unticked, with the reason.

## 7. Tick and report

Tick the slice in `docs/checklist.md`. Commit only when asked, after `verify`; stage only this slice's files and check the diff for secrets. Reply:

```
Process deviations this run: <none, or list>

Slice: <id and title>
Proof command: <exact command>
<pasted output>

Files changed: <list>
Check yourself: <what to try in the browser>
Checklist: <what was ticked>
Commit: <sha and subject, or "not committed">

Next: <next unchecked slice>
```

Do not start the next slice unless asked.
