/**
 * Optional error reporting with Sentry. Off unless `VITE_SENTRY_DSN` is set, and the library is
 * only downloaded then. Before anything leaves the browser it is stripped of cookies, headers,
 * request bodies and address query strings (a one-time sign-in code lives in one), and
 * breadcrumbs of console output and typing are dropped.
 */
type Sentry = typeof import('@sentry/react')

let loaded: Promise<Sentry> | null = null

const withoutQuery = (value: unknown) =>
  typeof value === 'string' ? (value.split(/[?#]/)[0] ?? value) : value

type EventLike = {
  request?: {
    url?: string
    cookies?: unknown
    headers?: unknown
    data?: unknown
    query_string?: unknown
  }
}

export function scrubEvent<E extends EventLike>(event: E): E {
  const request = event.request
  if (request) {
    delete request.cookies
    delete request.headers
    delete request.data
    delete request.query_string
    if (request.url) request.url = withoutQuery(request.url) as string
  }
  return event
}

type CrumbLike = { category?: string; data?: Record<string, unknown> }

/** Returns null to drop a breadcrumb, or the breadcrumb with query strings removed. */
export function scrubBreadcrumb<C extends CrumbLike>(crumb: C): C | null {
  if (crumb.category === 'console' || crumb.category?.startsWith('ui.input')) return null
  if (crumb.data) {
    for (const key of ['url', 'to', 'from']) {
      if (key in crumb.data) crumb.data[key] = withoutQuery(crumb.data[key])
    }
  }
  return crumb
}

export function initMonitoring(dsn: string | undefined): void {
  if (!dsn || loaded) return
  loaded = import('@sentry/react').then((sentry) => {
    sentry.init({
      dsn,
      // Collect none of what is optional; scrubEvent and scrubBreadcrumb then check what is left.
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: false,
        httpBodies: [],
        urlQueryParams: false,
      },
      tracesSampleRate: 0,
      beforeSend: scrubEvent,
      beforeBreadcrumb: scrubBreadcrumb,
    })
    return sentry
  })
}

/** Reports a caught error. Does nothing when monitoring is off, and never throws. */
export function reportError(error: unknown): void {
  void loaded?.then((sentry) => sentry.captureException(error)).catch(() => undefined)
}

/** For tests: forget that monitoring was started. */
export function resetMonitoring(): void {
  loaded = null
}
