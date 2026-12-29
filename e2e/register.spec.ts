import { API_URL, expect, test } from './fixtures'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
}

test('register, then verify with the emailed code, ends signed in on the home page', async ({
  page,
}) => {
  const sent: { register?: unknown; verify?: unknown } = {}
  const json = (status: number, body: unknown) => ({
    status,
    headers: CORS,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })

  await page.route(`${API_URL}/api/v1/auth/register`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    sent.register = route.request().postDataJSON()
    return route.fulfill(
      json(201, { status: 'success', message: 'ok', data: { email: 'ada@example.com' } }),
    )
  })
  await page.route(`${API_URL}/api/v1/auth/verify-email`, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    sent.verify = route.request().postDataJSON()
    return route.fulfill(
      json(200, {
        status: 'success',
        message: 'ok',
        data: { access: 'access-1', refresh: 'refresh-1', restored: false },
      }),
    )
  })

  await page.goto('/login')
  await page.getByRole('link', { name: 'Create an account' }).click()
  await expect(page).toHaveURL('/register')

  await page.getByLabel('Email').fill('Ada@Example.com')
  await page.getByLabel('First name').fill('Ada')
  await page.getByLabel('Password', { exact: true }).fill('Sunrise-42-Harbor!')
  await page.getByLabel('Confirm password').fill('Sunrise-42-Harbor!')
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page).toHaveURL('/verify-email')
  await expect(page.getByText('ada@example.com')).toBeVisible()
  await expect(page.getByRole('button', { name: /resend code in/i })).toBeDisabled()

  // Reloading keeps the email but forgets the password, so the page asks for it again.
  await page.reload()
  await expect(page.getByText('ada@example.com')).toBeVisible()
  await expect(page.getByLabel('Password')).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain('Sunrise')

  await page.getByLabel('Password').fill('Sunrise-42-Harbor!')
  await page.getByLabel('Verification code').fill('123 456')
  await page.getByRole('button', { name: 'Verify email' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page).toHaveURL('/')
  expect(sent.register).toEqual({
    email: 'ada@example.com',
    first_name: 'Ada',
    last_name: '',
    password: 'Sunrise-42-Harbor!',
  })
  expect(sent.verify).toEqual({
    email: 'ada@example.com',
    otp: 123456,
    password: 'Sunrise-42-Harbor!',
  })
  expect(await page.evaluate(() => localStorage.getItem('arcip.refresh'))).toBe('refresh-1')
})
