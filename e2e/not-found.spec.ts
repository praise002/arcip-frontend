import { expect, test } from './fixtures'

test('an unknown address shows the not-found page, and the link goes home', async ({ page }) => {
  await page.goto('/nope')

  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  await page.getByRole('link', { name: 'Go to the home page' }).click()
  // Signed out, so the home page sends the visitor on to sign in.
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  await expect(page).toHaveURL('/login')
})
