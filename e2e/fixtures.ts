import { expect, test as base } from '@playwright/test'

export { expect }

/** Base URL the app is built with for browser tests. Nothing listens there. */
export const API_URL = 'http://api.e2e.test'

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
      // Every signed-in page loads the profile for the header, so every test gets it.
      await page.route(`${API_URL}/api/v1/profile`, (route) => {
        const headers = {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': 'authorization, content-type, accept',
          'access-control-allow-methods': 'GET, POST, OPTIONS',
        }
        if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
        return route.fulfill({
          status: 200,
          headers,
          contentType: 'application/json',
          body: JSON.stringify({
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
        })
      })
      await use(unmocked)
      expect(unmocked, 'API requests with no mock; add page.route(...) in the test').toEqual([])
    },
    { auto: true },
  ],
})
