import { http, HttpResponse, type RequestHandler } from 'msw'

/** Full URL of a backend route, as the client builds it. */
export function apiUrl(path: string): string {
  return `${import.meta.env.VITE_API_URL}/api/v1${path}`
}

/** Handlers every test starts with. Add a route here only when most tests need it. */
export const handlers: RequestHandler[] = [
  // Every signed-in page sits in the app shell, which loads the profile.
  http.get(apiUrl('/profile'), () =>
    HttpResponse.json({
      status: 'success',
      message: 'ok',
      data: {
        id: 'user-1',
        first_name: 'Ada',
        last_name: 'Lovelace',
        email: 'ada@example.com',
        company: null,
        plan: 'free',
        created_at: '2026-01-01T00:00:00Z',
      },
    }),
  ),
  // The home page shows plan usage and a getting-started list.
  http.get(apiUrl('/profile/usage'), () =>
    HttpResponse.json({
      status: 'success',
      message: 'ok',
      data: {
        plan: 'free',
        products_used: 1,
        products_allowed: 1,
        competitors_used: 2,
        competitors_allowed: 3,
        runs_used: 1,
        runs_allowed: 5,
        runs_remaining: 4,
        resets_at: '2026-02-01T00:00:00Z',
      },
    }),
  ),
  // The dashboard also lists the latest reports, alerts and research runs.
  ...['/reports', '/alerts', '/research/jobs'].map((path) =>
    http.get(apiUrl(path), () =>
      HttpResponse.json({
        status: 'success',
        message: 'ok',
        data: [],
        meta: { total: 0, limit: 20, offset: 0 },
      }),
    ),
  ),
]
