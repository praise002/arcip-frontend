import { expect, test as base } from '@playwright/test'

export { expect }

/** Base URL the app is built with for browser tests. Nothing listens there. */
export const API_URL = 'http://api.e2e.test'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
}

const DEFAULT_DATA: Record<string, unknown> = {
  '/profile': {
    id: 'user-1',
    first_name: 'Ada',
    last_name: 'Lovelace',
    email: 'ada@example.com',
    company: null,
    plan: 'free',
    created_at: '2026-01-01T00:00:00Z',
  },
  '/profile/usage': {
    plan: 'free',
    products_used: 1,
    products_allowed: 1,
    competitors_used: 1,
    competitors_allowed: 3,
    runs_used: 1,
    runs_allowed: 5,
    runs_remaining: 4,
    resets_at: '2026-02-01T00:00:00Z',
  },
}

/** The lists the dashboard shows; empty unless a test replaces them. */
const DEFAULT_LISTS = ['/reports', '/alerts', '/research/jobs']

type Fixtures = {
  /** API requests the test did not mock. The test fails if any are left at its end. */
  unmocked: string[]
}

export const test = base.extend<Fixtures>({
  unmocked: [
    async ({ page }, use) => {
      const unmocked: string[] = []
      // Registered first, so a test's own `page.route` for the same URL wins.
      await page.route(`${API_URL}/**`, (route) => {
        unmocked.push(`${route.request().method()} ${route.request().url()}`)
        return route.abort('failed')
      })
      // Every signed-in page loads these for the header and the home page, so every test gets them.
      for (const [path, data] of Object.entries(DEFAULT_DATA)) {
        await page.route(`${API_URL}/api/v1${path}`, (route) => {
          if (route.request().method() === 'OPTIONS')
            return route.fulfill({ status: 204, headers: CORS })
          return route.fulfill({
            status: 200,
            headers: CORS,
            contentType: 'application/json',
            body: JSON.stringify({ status: 'success', message: 'ok', data }),
          })
        })
      }
      for (const path of DEFAULT_LISTS) {
        await page.route(`${API_URL}/api/v1${path}?*`, (route) => {
          if (route.request().method() === 'OPTIONS')
            return route.fulfill({ status: 204, headers: CORS })
          return route.fulfill({
            status: 200,
            headers: CORS,
            contentType: 'application/json',
            body: JSON.stringify({
              status: 'success',
              message: 'ok',
              data: [],
              meta: { total: 0, limit: 5, offset: 0 },
            }),
          })
        })
      }
      await use(unmocked)
      expect(unmocked, 'API requests with no mock; add page.route(...) in the test').toEqual([])
    },
    { auto: true },
  ],
})
