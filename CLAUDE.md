# ARCIP Frontend

Web app for the ARCIP backend (`../Automated Research & Competitive Intelligence Platform`, API at
`/api/v1`). Vite, React, TypeScript, Tailwind, shadcn/ui, React Router, TanStack Query.

## Sources of truth

- `docs/FRONTEND_PLAN.md`: stack, decisions F1-F9, routes, milestones
- `docs/checklist.md`: progress; `docs/specs/`: requirements and acceptance criteria
- The backend's OpenAPI and `src/<domain>/schemas.py`: the API contract. The backend wins over any guess

## Workflow

Spec, approval, `implement` one slice, `verify` before committing. Style: the `react-frontend-style` skill.

## Conventions

- `src/features/<domain>/` holds queries, mutations, components and zod schemas. Shared code is in `src/lib/` and `src/components/ui/`.
- API types come from the generated OpenAPI file; never hand-copy a backend type.
- Only `src/lib/api/` calls `fetch`. Components use feature hooks.
- Server errors are mapped from `err_code` in one place. 422 `errors` become form field errors.
- User and admin sessions are separate (own tokens, own wrapper). Refresh is single-flight (Web Locks).
- Reports render as markdown with no raw HTML. Never use `dangerouslySetInnerHTML`.
- Ids are UUIDs. Show and send only those.
- No secrets in the bundle. Only `VITE_*` settings, read through `src/lib/env.ts`.

## Commands

```bash
npm run dev          # http://localhost:5173
npm run typecheck && npm run lint && npm run format:check && npm test
npm run format       # Prettier (with the Tailwind class sorter)
npm run e2e          # Playwright against route mocks
npm run gen:api      # regenerate types from the backend OpenAPI
```
