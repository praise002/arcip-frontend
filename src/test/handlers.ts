import type { RequestHandler } from 'msw'

/** Full URL of a backend route, as the client builds it. */
export function apiUrl(path: string): string {
  return `${import.meta.env.VITE_API_URL}/api/v1${path}`
}

/** Handlers every test starts with. Add a route here only when most tests need it. */
export const handlers: RequestHandler[] = []
