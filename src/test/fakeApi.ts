import { http, HttpResponse, type HttpHandler } from 'msw'
import { apiUrl } from '@/test/handlers'
import { server } from '@/test/server'

type Json = Record<string, unknown>

export const success = (data: unknown, init?: ResponseInit & { meta?: Json }) =>
  HttpResponse.json(
    { status: 'success', message: 'ok', data, ...(init?.meta ? { meta: init.meta } : {}) },
    init,
  )

export const failure = (status: number, err_code: string, message = 'nope') =>
  HttpResponse.json({ status: 'failure', message, err_code }, { status })

/** One page of a list, in the backend's shape. */
export function paged(items: unknown[], url: URL) {
  const limit = Number(url.searchParams.get('limit') ?? 20)
  const offset = Number(url.searchParams.get('offset') ?? 0)
  return success(items.slice(offset, offset + limit), {
    meta: { total: items.length, limit, offset },
  })
}

export const product = (over: Json = {}) => ({
  id: 'p1',
  name: 'Acme CRM',
  website: 'https://acme.example',
  description: 'A CRM',
  created_at: '2026-01-01T00:00:00Z',
  ...over,
})

export const competitorSummary = (over: Json = {}) => ({
  id: 'c1',
  name: 'Rival Inc',
  main_url: 'https://rival.example',
  product_id: 'p1',
  product_name: 'Acme CRM',
  discovery_status: 'ready',
  created_at: '2026-01-02T00:00:00Z',
  ...over,
})

export const competitor = (over: Json = {}) => ({
  ...competitorSummary(),
  sources: [
    {
      id: 's1',
      source_type: 'website',
      url: 'https://rival.example/pricing',
      last_scraped_at: null,
      created_at: '2026-01-02T00:00:00Z',
    },
  ],
  ...over,
})

type Store<T> = { items: T[] }

/**
 * An in-memory backend for products and competitors. Returns the stores so a test can look at
 * what the page did, and add rows before it starts.
 */
export function fakeCatalog(initial: { products?: Json[]; competitors?: Json[] } = {}) {
  const products: Store<Json> = { items: initial.products ?? [] }
  const competitors: Store<Json> = { items: initial.competitors ?? [] }
  const calls = { discover: 0 }
  let counter = 100

  const handlers: HttpHandler[] = [
    http.get(apiUrl('/products'), ({ request }) => paged(products.items, new URL(request.url))),
    http.post(apiUrl('/products'), async ({ request }) => {
      const body = (await request.json()) as Json
      const row = product({ id: `p${(counter += 1)}`, ...body })
      products.items.push(row)
      return success(row, { status: 201 })
    }),
    http.patch(apiUrl('/products/:id'), async ({ params, request }) => {
      const row = products.items.find((item) => item.id === params.id)
      if (!row) return failure(404, 'not_found')
      Object.assign(row, await request.json())
      return success(row)
    }),
    http.delete(apiUrl('/products/:id'), ({ params }) => {
      if (competitors.items.some((item) => item.product_id === params.id)) {
        return failure(409, 'product_has_competitors')
      }
      products.items = products.items.filter((item) => item.id !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),
    http.get(apiUrl('/competitors'), ({ request }) =>
      paged(competitors.items, new URL(request.url)),
    ),
    http.post(apiUrl('/competitors'), async ({ request }) => {
      const body = (await request.json()) as Json
      const owner = products.items.find((item) => item.id === body.product_id)
      const row = competitor({
        id: `c${(counter += 1)}`,
        product_name: owner?.name ?? '',
        discovery_status: 'pending',
        sources: [],
        ...body,
      })
      competitors.items.push(row)
      return success(row, { status: 201 })
    }),
    http.get(apiUrl('/competitors/:id'), ({ params }) => {
      const row = competitors.items.find((item) => item.id === params.id)
      return row ? success(row) : failure(404, 'not_found')
    }),
    http.patch(apiUrl('/competitors/:id'), async ({ params, request }) => {
      const row = competitors.items.find((item) => item.id === params.id)
      if (!row) return failure(404, 'not_found')
      Object.assign(row, await request.json())
      return success(row)
    }),
    http.delete(apiUrl('/competitors/:id'), ({ params }) => {
      competitors.items = competitors.items.filter((item) => item.id !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(apiUrl('/competitors/:id/discover'), ({ params }) => {
      calls.discover += 1
      const row = competitors.items.find((item) => item.id === params.id)
      if (row) row.discovery_status = 'discovering'
      return success(null, { status: 202 })
    }),
  ]
  server.use(...handlers)
  return { products, competitors, calls }
}
