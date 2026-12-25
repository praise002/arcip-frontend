import { expect, test } from './fixtures'

test('the app loads and sends a signed-out visitor to the sign-in page', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  await expect(page).toHaveURL('/login')
})

test('a request to the API that the test did not mock fails the test', async ({
  page,
  unmocked,
}) => {
  await page.goto('/')
  await page.evaluate(() => fetch('http://api.e2e.test/api/v1/competitors').catch(() => null))

  expect(unmocked.splice(0)).toEqual(['GET http://api.e2e.test/api/v1/competitors'])
})
