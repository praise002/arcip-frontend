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

export const reportSummary = (over: Json = {}) => ({
  id: 'r1',
  competitor: competitorSummary(),
  created_at: '2026-01-10T09:00:00Z',
  delivered_at: null,
  delivery_status: 'not_sent',
  sources_count: 4,
  status: 'completed',
  ...over,
})

export const report = (over: Json = {}) => ({
  ...reportSummary(),
  content: '# Rival Inc\n\nThey **cut prices** by 10%.',
  feedback: null,
  ...over,
})

export const job = (over: Json = {}) => ({
  id: 'j1',
  competitor: competitorSummary(),
  job_type: 'on_demand',
  status: 'pending',
  created_at: '2026-01-10T08:00:00Z',
  started_at: null,
  completed_at: null,
  ...over,
})

/** In-memory research jobs and reports. */
export function fakeResearch(initial: { reports?: Json[]; jobs?: Json[] } = {}) {
  const reports: Store<Json> = { items: initial.reports ?? [] }
  const jobs: Store<Json> = { items: initial.jobs ?? [] }
  const calls = {
    trigger: [] as unknown[],
    resend: 0,
    queries: [] as string[],
    rated: [] as unknown[],
  }

  server.use(
    http.post(apiUrl('/research/trigger'), async ({ request }) => {
      const body = await request.json()
      calls.trigger.push(body)
      const row = job({ id: `j${100 + jobs.items.length}`, status: 'pending' })
      jobs.items.push(row)
      return success({ job_id: row.id, status: 'pending' }, { status: 202 })
    }),
    http.get(apiUrl('/research/jobs'), ({ request }) => paged(jobs.items, new URL(request.url))),
    http.get(apiUrl('/research/jobs/:id'), ({ params }) => {
      const row = jobs.items.find((item) => item.id === params.id)
      return row ? success(row) : failure(404, 'not_found')
    }),
    http.get(apiUrl('/reports'), ({ request }) => {
      const url = new URL(request.url)
      const q = url.searchParams.get('q')
      calls.queries.push(q ?? '')
      const found = q
        ? reports.items.filter((item) =>
            JSON.stringify(item).toLowerCase().includes(q.toLowerCase()),
          )
        : reports.items
      return paged(found, url)
    }),
    http.get(apiUrl('/reports/:id'), ({ params }) => {
      const row = reports.items.find((item) => item.id === params.id)
      return row ? success(row) : failure(404, 'not_found')
    }),
    http.post(apiUrl('/reports/:id/feedback'), async ({ params, request }) => {
      const row = reports.items.find((item) => item.id === params.id)
      if (!row) return failure(404, 'not_found')
      const body = (await request.json()) as Json
      calls.rated.push(body)
      row.feedback = { id: 'f1', created_at: '2026-01-11T00:00:00Z', comment: null, ...body }
      return success(row.feedback, { status: 201 })
    }),
    http.post(apiUrl('/reports/:id/resend'), ({ params }) => {
      const row = reports.items.find((item) => item.id === params.id)
      if (!row) return failure(404, 'not_found')
      calls.resend += 1
      row.delivery_status = 'pending'
      return success(null, { status: 202 })
    }),
  )
  return { reports, jobs, calls }
}

export const alertSummary = (over: Json = {}) => ({
  id: 'a1',
  competitor: competitorSummary(),
  signal_type: 'pricing',
  content: 'Rival cut the Pro plan from $50 to $45.',
  source_url: 'https://rival.example/pricing',
  created_at: '2026-01-12T10:00:00Z',
  delivered_at: null,
  ...over,
})

export function fakeAlerts(alerts: Json[] = []) {
  server.use(
    http.get(apiUrl('/alerts'), ({ request }) => paged(alerts, new URL(request.url))),
    http.get(apiUrl('/alerts/:id'), ({ params }) => {
      const row = alerts.find((item) => item.id === params.id)
      return row ? success(row) : failure(404, 'not_found')
    }),
  )
}

export const schedule = (over: Json = {}) => ({
  status: 'paused',
  frequency: 'weekly',
  day_of_week: 'Monday',
  scheduled_time: '09:00:00',
  timezone: 'UTC',
  alerts_enabled: true,
  created_at: null,
  updated_at: null,
  ...over,
})

/** The schedule, run-now, profile update, change-password, export and delete endpoints. */
export function fakeSettings(initial: Json = schedule()) {
  const state = {
    schedule: initial,
    patches: [] as unknown[],
    profilePatches: [] as unknown[],
    passwordBodies: [] as unknown[],
    runNow: 0,
    deleted: 0,
  }
  server.use(
    http.get(apiUrl('/schedule'), () => success(state.schedule)),
    http.patch(apiUrl('/schedule'), async ({ request }) => {
      const body = (await request.json()) as Json
      state.patches.push(body)
      state.schedule = { ...state.schedule, ...body }
      return success(state.schedule)
    }),
    http.post(apiUrl('/schedule/run-now'), () => {
      state.runNow += 1
      return success({ job_ids: ['j1', 'j2'], status: 'pending' }, { status: 202 })
    }),
    http.patch(apiUrl('/profile'), async ({ request }) => {
      const body = (await request.json()) as Json
      state.profilePatches.push(body)
      return success({
        id: 'user-1',
        email: 'ada@example.com',
        plan: 'free',
        created_at: '2026-01-01T00:00:00Z',
        ...body,
      })
    }),
    http.post(apiUrl('/auth/change-password'), async ({ request }) => {
      state.passwordBodies.push(await request.json())
      return success({ access: 'access-new', refresh: 'refresh-new' })
    }),
    http.get(apiUrl('/profile/export'), () => success({ profile: { email: 'ada@example.com' } })),
    http.delete(apiUrl('/profile'), () => {
      state.deleted += 1
      return success(
        { deletion_requested_at: '2026-02-01T00:00:00Z', erase_after: '2026-03-03T00:00:00Z' },
        { status: 202 },
      )
    }),
  )
  return state
}

export const adminUser = (over: Json = {}) => ({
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
  ...over,
})

export const adminUserDetail = (over: Json = {}) => ({
  ...adminUser(),
  company: null,
  competitors: 2,
  jobs: 7,
  reports: 5,
  model_cost_usd: 1.2345,
  schedule_status: 'active',
  sign_in_methods: ['password'],
  updated_at: '2026-01-02T00:00:00Z',
  ...over,
})

/** An in-memory admin backend. `seen` records who each request said they were. */
export function fakeAdmin(
  initial: { users?: Json[]; logs?: Json[]; review?: Json[]; audit?: Json[] } = {},
) {
  const users: Store<Json> = { items: initial.users ?? [] }
  const seen: { path: string; auth: string | null }[] = []
  const actions: { path: string; method: string; body: unknown }[] = []
  const track = (request: Request) =>
    seen.push({ path: new URL(request.url).pathname, auth: request.headers.get('Authorization') })

  server.use(
    http.post(apiUrl('/admin/auth/login'), async ({ request }) => {
      const body = (await request.json()) as Json
      if (body.password !== 'Admin-pass-42!') return failure(401, 'invalid_email_or_password')
      return success({ access: 'admin-access-1', refresh: 'admin-refresh-1' })
    }),
    http.post(apiUrl('/admin/auth/logout'), ({ request }) => {
      track(request)
      return success(null)
    }),
    http.get(apiUrl('/admin/users'), ({ request }) => {
      track(request)
      const url = new URL(request.url)
      const search = url.searchParams.get('search')?.toLowerCase()
      const status = url.searchParams.get('status')
      const found = users.items.filter(
        (item) =>
          (!search || JSON.stringify(item).toLowerCase().includes(search)) &&
          (!status || item.status === status),
      )
      return paged(found, url)
    }),
    http.get(apiUrl('/admin/users/:id'), ({ params, request }) => {
      track(request)
      const row = users.items.find((item) => item.id === params.id)
      return row ? success({ ...adminUserDetail(), ...row }) : failure(404, 'not_found')
    }),
    ...(
      [
        'disable',
        'enable',
        'cancel-deletion',
        'reset-runs',
        'revoke-sessions',
        'password-reset',
      ] as const
    ).map((action) =>
      http.post(apiUrl(`/admin/users/:id/${action}`), async ({ request, params }) => {
        actions.push({ path: action, method: 'POST', body: await request.json().catch(() => null) })
        const row = users.items.find((item) => item.id === params.id)
        if (row && action === 'disable') row.status = 'disabled'
        if (row && action === 'enable') row.status = 'active'
        return success(row ?? null)
      }),
    ),
    http.put(apiUrl('/admin/users/:id/plan'), async ({ request, params }) => {
      const body = (await request.json()) as Json
      actions.push({ path: 'plan', method: 'PUT', body })
      const row = users.items.find((item) => item.id === params.id)
      if (row) row.plan = body.plan
      return success(row ?? null)
    }),
    http.delete(apiUrl('/admin/users/:id'), async ({ request, params }) => {
      actions.push({ path: '', method: 'DELETE', body: await request.json() })
      const row = users.items.find((item) => item.id === params.id)
      if (row) row.status = 'pending_deletion'
      return success(row ?? null)
    }),
    http.get(apiUrl('/admin/logs'), ({ request }) => {
      track(request)
      const url = new URL(request.url)
      actions.push({ path: `logs?${url.searchParams.toString()}`, method: 'GET', body: null })
      return paged(initial.logs ?? [], url)
    }),
    http.get(apiUrl('/admin/reports/review'), ({ request }) =>
      paged(initial.review ?? [], new URL(request.url)),
    ),
    http.get(apiUrl('/admin/reports/review/:id'), ({ params }) => {
      const row = (initial.review ?? []).find((item) => item.id === params.id)
      return row ? success(row) : failure(404, 'not_found')
    }),
    http.get(apiUrl('/admin/audit-log'), ({ request }) =>
      paged(initial.audit ?? [], new URL(request.url)),
    ),
    http.get(apiUrl('/admin/user-audit-log'), ({ request }) => paged([], new URL(request.url))),
    http.get(apiUrl('/admin/costs'), ({ request }) =>
      paged(
        [
          {
            month: '2026-01',
            cost_usd: 12.5,
            model_calls: 40,
            search_calls: 12,
            firecrawl_credits: 30,
            input_tokens: 1,
            output_tokens: 2,
            unpriced_calls: 0,
          },
        ],
        new URL(request.url),
      ),
    ),
    http.get(apiUrl('/admin/costs/users'), ({ request }) =>
      paged(
        [
          {
            user_id: 'u1',
            email: 'grace@example.com',
            cost_usd: 3.21,
            model_calls: 9,
            search_calls: 3,
            firecrawl_credits: 6,
            input_tokens: 1,
            output_tokens: 2,
            unpriced_calls: 0,
          },
        ],
        new URL(request.url),
      ),
    ),
  )
  return { users, seen, actions }
}
