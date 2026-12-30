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

const failure = (err_code: string) => ({ status: 'failure', message: 'nope', err_code })

test('a wrong password shows one message, then the right one signs in', async ({ page }) => {
  let attempts = 0
  await page.route(`${API_URL}/api/v1/auth/login`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    attempts += 1
    const { password } = route.request().postDataJSON() as { password: string }
    if (password !== 'Sunrise-42-Harbor!')
      return reply(route, 401, failure('invalid_email_or_password'))
    return reply(route, 200, {
      status: 'success',
      message: 'ok',
      data: { access: 'access-1', refresh: 'refresh-1', restored: false },
    })
  })

  // A signed-out visitor starts on the home page and follows its sign-in link.
  await page.goto('/')
  await page.getByRole('link', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/login')

  await page.getByLabel('Email').fill('ada@example.com')
  await page.getByLabel('Password').fill('not-it')
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('alert')).toHaveText('Wrong email or password.')
  await expect(page.getByLabel('Email')).toHaveValue('ada@example.com')
  await expect(page.getByLabel('Password')).toBeFocused()

  await page.getByLabel('Password').fill('Sunrise-42-Harbor!')
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page).toHaveURL('/')
  expect(attempts).toBe(2)
  expect(await page.evaluate(() => localStorage.getItem('arcip.refresh'))).toBe('refresh-1')
  expect(page.url()).not.toContain('Sunrise')

  // The header shows the name, and signing out returns to a clean /login.
  await page.route(`${API_URL}/api/v1/auth/logout`, (route) =>
    route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: CORS })
      : reply(route, 200, { status: 'success', message: 'ok', data: null }),
  )
  await page.getByRole('button', { name: 'Ada Lovelace' }).click()
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  await expect(page).toHaveURL('/login')
  expect(await page.evaluate(() => localStorage.getItem('arcip.refresh'))).toBeNull()
})
