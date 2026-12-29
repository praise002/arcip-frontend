import type { Page, Route } from '@playwright/test'
import { API_URL, expect, test } from './fixtures'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
}

/** A backend whose refresh tokens work once, shared by every page of the test. */
function refreshBackend() {
  const used = new Set<string>()
  const seen: string[] = []
  let count = 0
  async function handle(route: Route) {
    const request = route.request()
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    const token = (request.headers()['authorization'] ?? '').replace('Bearer ', '')
    seen.push(token)
    await new Promise((resolve) => setTimeout(resolve, 150))
    if (used.has(token)) {
      return route.fulfill({
        status: 401,
        headers: CORS,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'failure', message: 'used', err_code: 'invalid_token' }),
      })
    }
    used.add(token)
    count += 1
    return route.fulfill({
      status: 200,
      headers: CORS,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'success',
        message: 'ok',
        data: { access: `access-${count}`, refresh: `refresh-${count}` },
      }),
    })
  }
  return {
    seen,
    attach: (page: Page) => page.route(`${API_URL}/api/v1/auth/token/refresh`, handle),
  }
}

test('reloading with a stored token shows the page it was on, and replaces the token', async ({
  page,
}) => {
  const backend = refreshBackend()
  await backend.attach(page)
  await page.goto('/login')
  await page.evaluate(() => localStorage.setItem('arcip.refresh', 'refresh-0'))

  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page).toHaveURL('/')
  expect(await page.evaluate(() => localStorage.getItem('arcip.refresh'))).toBe('refresh-1')
  expect(backend.seen).toEqual(['refresh-0'])
})

test('two tabs starting together never send the same refresh token twice (real Web Locks)', async ({
  page,
  context,
}) => {
  const backend = refreshBackend()
  await backend.attach(page)
  await page.goto('/login')
  expect(await page.evaluate(() => 'locks' in navigator)).toBe(true)
  await page.evaluate(() => localStorage.setItem('arcip.refresh', 'refresh-0'))

  const other = await context.newPage()
  await backend.attach(other)

  await Promise.all([page.goto('/'), other.goto('/')])

  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(other.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  expect(new Set(backend.seen).size).toBe(backend.seen.length)
  expect(backend.seen).toEqual(['refresh-0', 'refresh-1'])
  expect(await page.evaluate(() => localStorage.getItem('arcip.refresh'))).toBe('refresh-2')
})
