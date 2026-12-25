---
name: react-frontend-style
description: Use when writing, extending or reviewing code in the ARCIP frontend (Vite, React, TypeScript, Tailwind, shadcn/ui, TanStack Query, react-hook-form, zod). Covers the feature-folder layout, the typed API client and error mapping, query and mutation patterns, forms, polling, auth sessions, accessibility and testing conventions. Trigger on "add a page", "new feature", "add a form", "call this endpoint", "add a query/mutation", "review this component".
---

# ARCIP frontend style

## Layout

`src/features/<domain>/` = `api.ts` (calls), `queries.ts` (keys, hooks), `components/`, `schemas.ts` (zod), `*.test.tsx`. Pages are thin: they compose feature components and live in `src/routes/`. Shared UI is in `src/components/ui/` (shadcn); shared logic in `src/lib/`.

## API

- Types come from the generated OpenAPI (`src/lib/api/schema.d.ts`). Never retype a backend model.
- `src/lib/api/client.ts` is the only code that calls `fetch`. It unwraps `{status, message, data}`, returns `meta` for lists, adds the bearer token, retries once after a refresh on 401, and throws `ApiError {status, errCode, message, fieldErrors}`.
- `errors.ts` maps `err_code` to user-facing text. Unknown codes fall back to the server `message`. Add the code there, not in a component.

## Data

- One query-key factory per feature (`competitorKeys.list(params)`). Mutations invalidate the list and the detail they touch.
- Polling (job status, competitor discovery) uses `usePolling`: 3 s, backing off to 10 s, stops on a terminal status, pauses when the tab is hidden.
- Lists use `limit`/`offset` from `meta`; keep the page in the URL search params so it survives reload and sharing.

## Forms

react-hook-form + zod. Map `ApiError.fieldErrors` onto fields with `setError`. Disable submit while pending. Focus the first invalid field. Mirror backend limits (name 1-50, comment 2000, OTP 6 digits) but treat the server as the authority.

## Components

Function components, named exports, props typed inline or as `Props`. No `any`; use `unknown` and narrow. State lives as low as possible; server state stays in TanStack Query, not in `useState` or a global store. Loading uses skeletons; every list has an empty and an error state. Style with Tailwind utilities and shadcn variants; no inline styles, no new CSS files.

## Safety

No `dangerouslySetInnerHTML`. Reports render through `react-markdown` without raw HTML. Link `source_url` only if it starts with `http://` or `https://`, with `rel="noopener noreferrer"`. Tokens live only in `src/lib/auth/`; never log them or put them in a URL. User and admin sessions never share a store.

## Accessibility

Real `button`/`a`/`label` elements, keyboard operable, visible focus, status shown by text as well as colour, dialogs trap focus (use shadcn/Radix), headings in order.

## Tests

Vitest + Testing Library: query by role and label, assert what the user sees, mock the network with MSW using the real envelope and `err_code` values (never mock the client module). Playwright covers whole flows from `docs/FRONTEND_PLAN.md`. Name tests for behaviour: `shows the field error returned by the server`.
