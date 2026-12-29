import type { Route } from '@playwright/test'
import { API_URL, expect, test } from './fixtures'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
}

const reply = (route: Route, status: number, body: unknown) =>
  route.fulfill({
    status,
    headers: CORS,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })

test('Continue with Google goes out, comes back to /auth/callback and ends signed in on the saved page', async ({
  page,
}) => {
  const exchanges: unknown[] = []

  // The backend sends the browser to Google and Google back; here it comes straight back.
  await page.route(`${API_URL}/api/v1/auth/google`, (route) =>
    route.fulfill({
      status: 302,
      headers: { location: new URL('/auth/callback?code=abc&is_new=false', page.url()).href },
    }),
  )
  await page.route(`${API_URL}/api/v1/auth/token/exchange`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    exchanges.push(route.request().postDataJSON())
    await new Promise((resolve) => setTimeout(resolve, 150))
    return reply(route, 200, {
      status: 'success',
      message: 'ok',
      data: { access: 'access-1', refresh: 'refresh-1', restored: true },
    })
  })

  await page.goto('/login?next=%2F')
  await page.getByRole('link', { name: 'Continue with Google' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page).toHaveURL('/')
  expect(exchanges).toEqual([{ code: 'abc' }])
  expect(await page.evaluate(() => localStorage.getItem('arcip.refresh'))).toBe('refresh-1')
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0)
  // The one-time code is not left in the address bar or the history.
  expect(page.url()).not.toContain('abc')
})

test('a failed Google sign-in shows the message and a way back, and signs nobody in', async ({
  page,
}) => {
  await page.goto('/auth/callback?error=google_auth_failed')

  await expect(page.getByRole('alert')).toHaveText('Google sign-in failed. Please try again.')
  await page.getByRole('link', { name: 'Back to sign in' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('arcip.refresh'))).toBeNull()
})
