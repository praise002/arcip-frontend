import { expect, test } from './fixtures'

test('an unknown address shows the not-found page, and the link goes home', async ({ page }) => {
  await page.goto('/nope')

  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  await page.getByRole('link', { name: 'Go to the home page' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Know what your competitors are doing' }),
  ).toBeVisible()
  await expect(page).toHaveURL('/')
})
