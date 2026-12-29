import type { Route } from '@playwright/test'
import { API_URL, expect, test } from './fixtures'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

const reply = (route: Route, data: unknown, meta?: unknown) =>
  route.request().method() === 'OPTIONS'
    ? route.fulfill({ status: 204, headers: CORS })
    : route.fulfill({
        status: 200,
        headers: CORS,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', message: 'ok', data, ...(meta ? { meta } : {}) }),
      })

test('an admin signs in separately from the app and sees users', async ({ page }) => {
  const seen: { path: string; auth: string | undefined }[] = []
  await page.route(`${API_URL}/api/v1/admin/auth/login`, (route) =>
    reply(route, { access: 'admin-access', refresh: 'admin-refresh' }),
  )
  await page.route(`${API_URL}/api/v1/admin/users?*`, (route) => {
    seen.push({ path: route.request().url(), auth: route.request().headers()['authorization'] })
    return reply(
      route,
      [
        {
          id: 'u1',
          email: 'grace@example.com',
          first_name: 'Grace',
          last_name: 'Hopper',
          plan: 'free',
          status: 'active',
          is_email_verified: true,
          admin_reason: null,
          created_at: '2026-01-01T00:00:00Z',
          disabled_at: null,
          deletion_requested_at: null,
          erase_after: null,
        },
      ],
      { total: 1, limit: 20, offset: 0 },
    )
  })

  // The app's sign-in page is not the admin's.
  await page.goto('/admin')
  await expect(page).toHaveURL('/admin/login')
  await expect(page.getByRole('heading', { level: 1, name: 'Admin sign in' })).toBeVisible()

  await page.getByLabel('Email').fill('root@example.com')
  await page.getByLabel('Password').fill('Admin-pass-42!')
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Users' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'grace@example.com' })).toBeVisible()
  expect(seen.every((entry) => entry.auth === 'Bearer admin-access')).toBe(true)
  const stored = await page.evaluate(() => ({
    admin: localStorage.getItem('arcip.admin.refresh'),
    user: localStorage.getItem('arcip.refresh'),
  }))
  expect(stored).toEqual({ admin: 'admin-refresh', user: null })

  // A reload keeps the admin signed in (it refreshes its own token).
  await page.route(`${API_URL}/api/v1/admin/auth/refresh`, (route) =>
    reply(route, { access: 'admin-access-2', refresh: 'admin-refresh-2' }),
  )
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Users' })).toBeVisible()
})
