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
]
