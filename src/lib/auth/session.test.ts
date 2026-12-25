import { http, HttpResponse, delay } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  api,
  ApiError,
  setRefreshHandler,
  setSignOutHandler,
  setTokenProvider,
} from '@/lib/api/client'
import { connectApi, createSession, REFRESH_KEY, type Session } from '@/lib/auth/session'
import { apiUrl } from '@/test/handlers'
import { server } from '@/test/server'

const failure = (status: number, err_code: string) =>
  HttpResponse.json({ status: 'failure', message: 'nope', err_code }, { status })
const success = (data: unknown) => HttpResponse.json({ status: 'success', message: 'ok', data })

/** A backend whose refresh tokens work once, like the real one. */
function refreshBackend() {
  const used = new Set<string>()
  const seen: string[] = []
  let count = 0
  server.use(
    http.post(apiUrl('/auth/token/refresh'), async ({ request }) => {
      const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
      seen.push(token)
      await delay(10)
      if (used.has(token)) return failure(401, 'invalid_token')
      used.add(token)
      count += 1
      return success({ access: `access-${count}`, refresh: `refresh-${count}` })
    }),
  )
  return { seen, calls: () => seen.length }
}

/** One mutex shared by every simulated tab, like the browser's Web Locks. */
function fakeLocks() {
  let tail: Promise<unknown> = Promise.resolve()
  return {
    request<T>(_name: string, callback: () => Promise<T>): Promise<T> {
      const run = tail.then(callback, callback)
      tail = run.catch(() => undefined)
      return run
    },
  }
}

const sessions: Session[] = []
function tab(locks?: ReturnType<typeof fakeLocks>) {
  const session = createSession({ locks })
  sessions.push(session)
  return session
}

beforeEach(() => localStorage.clear())
afterEach(() => {
  for (const session of sessions.splice(0)) session.dispose()
  setTokenProvider(() => null)
  setRefreshHandler(null)
  setSignOutHandler(null)
  vi.restoreAllMocks()
})

describe('session: storing tokens (R-AUT-1)', () => {
  it('keeps the access token in memory and the refresh token under one key', () => {
    const session = tab()
    session.signIn({ access: 'a1', refresh: 'r1' })

    expect(session.getAccessToken()).toBe('a1')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('r1')
    expect(localStorage.length).toBe(1)
    expect(session.getSnapshot().status).toBe('signedIn')
  })

  it('sign out clears both', () => {
    const session = tab()
    session.signIn({ access: 'a1', refresh: 'r1' })
    session.signOut()

    expect(session.getAccessToken()).toBeNull()
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
    expect(session.getSnapshot().status).toBe('signedOut')
  })

  it('tells subscribers when the state changes', () => {
    const session = tab()
    const listener = vi.fn()
    session.subscribe(listener)
    session.signIn({ access: 'a1', refresh: 'r1' })
    session.signOut()
    expect(listener).toHaveBeenCalledTimes(2)
  })
})

describe('session: refresh (AC-AUT-1, 2, 4)', () => {
  it('AC-AUT-1: two requests that both get a 401 cause one refresh and both replay', async () => {
    const backend = refreshBackend()
    const session = tab()
    connectApi(session)
    session.signIn({ access: 'stale', refresh: 'refresh-0' })
    const replayed: string[] = []
    server.use(
      http.get(apiUrl('/profile'), ({ request }) => {
        const auth = request.headers.get('Authorization')
        if (auth === 'Bearer stale') return failure(401, 'invalid_token')
        replayed.push(auth ?? '')
        return success({ ok: true })
      }),
    )

    await Promise.all([api.get('/profile'), api.get('/profile')])

    expect(backend.calls()).toBe(1)
    expect(replayed).toEqual(['Bearer access-1', 'Bearer access-1'])
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-1')
  })

  it('AC-AUT-2: two tabs refreshing together never send the same refresh token twice', async () => {
    const backend = refreshBackend()
    const locks = fakeLocks()
    localStorage.setItem(REFRESH_KEY, 'refresh-0')
    const tabA = tab(locks)
    const tabB = tab(locks)

    const [a, b] = await Promise.all([tabA.refresh(), tabB.refresh()])

    expect(new Set(backend.seen).size).toBe(backend.seen.length)
    expect(backend.seen).toEqual(['refresh-0', 'refresh-1'])
    expect(a).toBe('access-1')
    expect(b).toBe('access-2')
    expect(tabA.getSnapshot().status).toBe('signedIn')
    expect(tabB.getSnapshot().status).toBe('signedIn')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-2')
  })

  it('AC-AUT-4: a network error or 503 on refresh keeps the session', async () => {
    const session = tab()
    session.signIn({ access: 'a1', refresh: 'r1' })

    server.use(http.post(apiUrl('/auth/token/refresh'), () => failure(503, 'service_unavailable')))
    await expect(session.refresh()).rejects.toMatchObject({ status: 503 })
    expect(session.getSnapshot().status).toBe('signedIn')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('r1')

    server.use(http.post(apiUrl('/auth/token/refresh'), () => HttpResponse.error()))
    await expect(session.refresh()).rejects.toMatchObject({ errCode: 'network_error' })
    expect(session.getSnapshot().status).toBe('signedIn')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('r1')
  })

  it('AC-AUT-4: a 401 on refresh signs out and clears the stored token', async () => {
    const session = tab()
    session.signIn({ access: 'a1', refresh: 'r1' })
    server.use(http.post(apiUrl('/auth/token/refresh'), () => failure(401, 'invalid_token')))

    await expect(session.refresh()).rejects.toBeInstanceOf(ApiError)

    expect(session.getSnapshot().status).toBe('signedOut')
    expect(session.getAccessToken()).toBeNull()
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('signs out when there is no refresh token to use', async () => {
    const session = tab()
    await expect(session.refresh()).rejects.toBeInstanceOf(ApiError)
    expect(session.getSnapshot().status).toBe('signedOut')
  })
})

describe('session: replaying a request (R-AUT-3, AC-AUT-3)', () => {
  it('replays once after a refresh and returns the second answer', async () => {
    refreshBackend()
    const session = tab()
    connectApi(session)
    session.signIn({ access: 'stale', refresh: 'refresh-0' })
    let hits = 0
    server.use(
      http.get(apiUrl('/profile'), ({ request }) => {
        hits += 1
        return request.headers.get('Authorization') === 'Bearer stale'
          ? failure(401, 'access_token_required')
          : success({ ok: true })
      }),
    )

    const result = await api.get<{ ok: boolean }>('/profile')

    expect(result.data).toEqual({ ok: true })
    expect(hits).toBe(2)
  })

  it('AC-AUT-3: a second 401 after the replay signs the user out', async () => {
    refreshBackend()
    const session = tab()
    connectApi(session)
    session.signIn({ access: 'stale', refresh: 'refresh-0' })
    let hits = 0
    server.use(
      http.get(apiUrl('/profile'), () => {
        hits += 1
        return failure(401, 'invalid_token')
      }),
    )

    await expect(api.get('/profile')).rejects.toMatchObject({ status: 401 })

    expect(hits).toBe(2)
    expect(session.getSnapshot().status).toBe('signedOut')
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('does not refresh for a 401 that is not about the token', async () => {
    const backend = refreshBackend()
    const session = tab()
    connectApi(session)
    session.signIn({ access: 'a1', refresh: 'refresh-0' })
    server.use(http.post(apiUrl('/auth/login'), () => failure(401, 'invalid_email_or_password')))

    await expect(api.post('/auth/login', { body: {} })).rejects.toMatchObject({
      errCode: 'invalid_email_or_password',
    })

    expect(backend.calls()).toBe(0)
    expect(session.getSnapshot().status).toBe('signedIn')
  })

  it('surfaces a network failure during refresh without signing out', async () => {
    const session = tab()
    connectApi(session)
    session.signIn({ access: 'stale', refresh: 'r1' })
    server.use(
      http.get(apiUrl('/profile'), () => failure(401, 'invalid_token')),
      http.post(apiUrl('/auth/token/refresh'), () => HttpResponse.error()),
    )

    await expect(api.get('/profile')).rejects.toMatchObject({ errCode: 'network_error' })

    expect(session.getSnapshot().status).toBe('signedIn')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('r1')
  })
})

describe('session: start up (R-AUT-5, AC-AUT-5)', () => {
  it('starts signed out when nothing is stored', () => {
    expect(tab().getSnapshot().status).toBe('signedOut')
  })

  it('with a stored token it is restoring until the refresh finishes, then replaces the token', async () => {
    refreshBackend()
    localStorage.setItem(REFRESH_KEY, 'refresh-0')
    const session = tab()
    expect(session.getSnapshot().status).toBe('restoring')

    await session.restore()

    expect(session.getSnapshot().status).toBe('signedIn')
    expect(session.getAccessToken()).toBe('access-1')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-1')
  })

  it('a rejected stored token leaves the user signed out', async () => {
    localStorage.setItem(REFRESH_KEY, 'old')
    server.use(http.post(apiUrl('/auth/token/refresh'), () => failure(401, 'invalid_token')))
    const session = tab()

    await session.restore()

    expect(session.getSnapshot().status).toBe('signedOut')
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('a network failure while restoring keeps the token and reports an error state', async () => {
    localStorage.setItem(REFRESH_KEY, 'r1')
    server.use(http.post(apiUrl('/auth/token/refresh'), () => HttpResponse.error()))
    const session = tab()

    await session.restore()

    expect(session.getSnapshot().status).toBe('unreachable')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('r1')
  })
})

describe('session: other tabs (R-AUT-6, AC-AUT-6)', () => {
  it('clearing the refresh token in another tab signs this tab out', () => {
    const session = tab()
    session.signIn({ access: 'a1', refresh: 'r1' })

    localStorage.removeItem(REFRESH_KEY)
    window.dispatchEvent(new StorageEvent('storage', { key: REFRESH_KEY, newValue: null }))

    expect(session.getSnapshot().status).toBe('signedOut')
    expect(session.getAccessToken()).toBeNull()
  })

  it('a refresh by another tab does not sign this tab out', () => {
    const session = tab()
    session.signIn({ access: 'a1', refresh: 'r1' })

    window.dispatchEvent(new StorageEvent('storage', { key: REFRESH_KEY, newValue: 'r2' }))

    expect(session.getSnapshot().status).toBe('signedIn')
  })

  it('ignores storage changes to other keys', () => {
    const session = tab()
    session.signIn({ access: 'a1', refresh: 'r1' })
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else', newValue: null }))
    expect(session.getSnapshot().status).toBe('signedIn')
  })
})

describe('session: secrets are not leaked (R-AUT-17, AC-AUT-26)', () => {
  it('writes no token to the console, history or any other storage', async () => {
    refreshBackend()
    const spies = [
      ...(['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m)),
      vi.spyOn(history, 'pushState'),
      vi.spyOn(history, 'replaceState'),
    ]
    const setItem = vi.spyOn(Storage.prototype, 'setItem')

    const session = tab()
    session.signIn({ access: 'access-secret', refresh: 'refresh-0' })
    await session.refresh()
    session.signOut()

    for (const spy of spies)
      expect(JSON.stringify(spy.mock.calls)).not.toMatch(/secret|refresh-|access-/)
    for (const call of setItem.mock.calls) expect(call[0]).toBe(REFRESH_KEY)
    expect(sessionStorage.length).toBe(0)
    expect(document.cookie).toBe('')
  })
})
