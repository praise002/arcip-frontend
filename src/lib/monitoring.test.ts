import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  initMonitoring,
  reportError,
  resetMonitoring,
  scrubBreadcrumb,
  scrubEvent,
} from '@/lib/monitoring'

const init = vi.fn()
const captureException = vi.fn()
vi.mock('@sentry/react', () => ({ init, captureException }))

beforeEach(() => {
  init.mockClear()
  captureException.mockClear()
  resetMonitoring()
})
afterEach(() => resetMonitoring())

describe('monitoring is off without a DSN', () => {
  it('does nothing, and reporting an error does not throw', async () => {
    initMonitoring(undefined)
    initMonitoring('')
    reportError(new Error('boom'))
    await Promise.resolve()
    expect(init).not.toHaveBeenCalled()
    expect(captureException).not.toHaveBeenCalled()
  })
})

describe('monitoring with a DSN', () => {
  it('starts once, collecting no optional data and with tracing off, and reports errors', async () => {
    initMonitoring('https://key@o1.ingest.sentry.io/1')
    initMonitoring('https://key@o1.ingest.sentry.io/1')
    const error = new Error('boom')
    reportError(error)

    await vi.waitFor(() => expect(captureException).toHaveBeenCalledWith(error))
    expect(init).toHaveBeenCalledTimes(1)
    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({
        tracesSampleRate: 0,
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpHeaders: false,
          httpBodies: [],
          urlQueryParams: false,
        },
      }),
    )
    const options = init.mock.calls[0]?.[0] as { beforeSend: unknown; beforeBreadcrumb: unknown }
    expect(options.beforeSend).toBe(scrubEvent)
    expect(options.beforeBreadcrumb).toBe(scrubBreadcrumb)
  })
})

describe('what is removed before anything is sent', () => {
  it('strips cookies, headers, bodies and the query string from the request', () => {
    const event = scrubEvent({
      request: {
        url: 'https://app.example/auth/callback?code=ONE-TIME&is_new=true#frag',
        cookies: { a: 'b' },
        headers: { Authorization: 'Bearer secret' },
        data: { password: 'hunter2' },
        query_string: 'code=ONE-TIME',
      },
    })
    expect(event.request).toEqual({ url: 'https://app.example/auth/callback' })
  })

  it('leaves an event with no request alone', () => {
    expect(scrubEvent({})).toEqual({})
  })

  it('drops console and typing breadcrumbs', () => {
    expect(scrubBreadcrumb({ category: 'console' })).toBeNull()
    expect(scrubBreadcrumb({ category: 'ui.input' })).toBeNull()
  })

  it('removes query strings from navigation and request breadcrumbs', () => {
    const crumb = scrubBreadcrumb({
      category: 'navigation',
      data: { from: '/login?next=%2Fx', to: '/auth/callback?code=ONE-TIME', other: 'kept?x' },
    })
    expect(crumb?.data).toEqual({ from: '/login', to: '/auth/callback', other: 'kept?x' })
    const fetchCrumb = scrubBreadcrumb({
      category: 'fetch',
      data: { url: 'http://api/x?token=abc', method: 'GET' },
    })
    expect(fetchCrumb?.data).toEqual({ url: 'http://api/x', method: 'GET' })
  })
})
