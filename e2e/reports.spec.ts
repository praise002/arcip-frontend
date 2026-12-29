import type { Route } from '@playwright/test'
import { API_URL, expect, test } from './fixtures'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, accept',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
}

const json = (route: Route, data: unknown) =>
  route.request().method() === 'OPTIONS'
    ? route.fulfill({ status: 204, headers: CORS })
    : route.fulfill({
        status: 200,
        headers: CORS,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', message: 'ok', data }),
      })

test('a report with a script and a tracking image shows its text and runs nothing', async ({
  page,
}) => {
  const requested: string[] = []
  page.on('request', (request) => requested.push(request.url()))

  await page.route(`${API_URL}/api/v1/auth/token/refresh`, (route) =>
    json(route, { access: 'access-1', refresh: 'refresh-1' }),
  )
  await page.route(`${API_URL}/api/v1/reports/r1`, (route) =>
    json(route, {
      id: 'r1',
      competitor: {
        id: 'c1',
        name: 'Rival Inc',
        main_url: 'https://rival.example',
        product_id: 'p1',
        product_name: 'Acme CRM',
        discovery_status: 'ready',
        created_at: '2026-01-02T00:00:00Z',
      },
      created_at: '2026-01-10T09:00:00Z',
      delivered_at: null,
      delivery_status: 'sent',
      sources_count: 3,
      status: 'completed',
      feedback: null,
      content: [
        '# Weekly summary',
        'They **cut prices** by 10%.',
        '<script>window.hacked = true</script>',
        '<img src="https://tracker.example/pixel.gif" onerror="window.hacked = true">',
        '![pixel](https://tracker.example/markdown.gif)',
        '[bad link](javascript:window.hacked=true)',
        '[good link](https://rival.example/pricing)',
      ].join('\n\n'),
    }),
  )

  await page.goto('/login')
  await page.evaluate(() => localStorage.setItem('arcip.refresh', 'refresh-0'))
  await page.goto('/reports/r1')

  await expect(page.getByRole('heading', { level: 1, name: 'Rival Inc report' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Weekly summary' })).toBeVisible()
  await expect(page.getByText('cut prices')).toBeVisible()
  await expect(page.getByRole('link', { name: 'good link' })).toHaveAttribute(
    'href',
    'https://rival.example/pricing',
  )
  await expect(page.getByRole('link', { name: 'bad link' })).toHaveCount(0)
  expect(
    await page.evaluate(() => (window as unknown as { hacked?: boolean }).hacked),
  ).toBeUndefined()
  expect(requested.filter((url) => url.includes('tracker.example'))).toEqual([])
})
