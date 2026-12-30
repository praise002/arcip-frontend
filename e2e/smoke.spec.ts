import { expect, test } from './fixtures'

test('the app loads and shows a signed-out visitor the home page', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { level: 1, name: 'Know what your competitors are doing' }),
  ).toBeVisible()
  await expect(page).toHaveURL('/')
})

test('a request to the API that the test did not mock fails the test', async ({
  page,
  unmocked,
}) => {
  await page.goto('/')
  await page.evaluate(() => fetch('http://api.e2e.test/api/v1/competitors').catch(() => null))

  expect(unmocked.splice(0)).toEqual(['GET http://api.e2e.test/api/v1/competitors'])
})
