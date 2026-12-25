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
      await use(unmocked)
      expect(unmocked, 'API requests with no mock; add page.route(...) in the test').toEqual([])
    },
    { auto: true },
  ],
})
