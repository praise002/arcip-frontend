import { act, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse, delay } from 'msw'
import { describe, expect, it } from 'vitest'
import { REFRESH_KEY } from '@/lib/auth/session'
import { apiUrl } from '@/test/handlers'
import { renderRoutes, SIGNED_IN, storedSession, testSession } from '@/test/renderRoutes'
import { server } from '@/test/server'

const report = { path: 'widgets/:id', element: <p>Widget page</p> }
const protectedExtra = [report]

const signInHeading = () => screen.getByRole('heading', { level: 1, name: 'Sign in' })

function refreshSucceeds() {
  server.use(
    http.post(apiUrl('/auth/token/refresh'), async () => {
      await delay(20)
      return HttpResponse.json({
        status: 'success',
        message: 'ok',
        data: { access: 'access-1', refresh: 'refresh-1' },
      })
    }),
  )
}

describe('protected pages (R-AUT-7, AC-AUT-7)', () => {
  it('shows a signed-out visitor the public home page at /', async () => {
    const { router } = renderRoutes('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: /what your competitors are doing/i }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  it('shows the dashboard at / after signing in', async () => {
    const { user, router, session } = renderRoutes('/')
    await user.click(await screen.findByRole('link', { name: 'Sign in' }))
    await screen.findByRole('heading', { level: 1, name: 'Sign in' })

    act(() => session.signIn(SIGNED_IN))

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('remembers a deep link and returns to it after signing in', async () => {
    const { router, session } = renderRoutes('/widgets/7?tab=2', { protectedExtra })
    await screen.findByRole('heading', { name: 'Sign in' })
    expect(router.state.location.search).toBe('?next=%2Fwidgets%2F7%3Ftab%3D2')

    act(() => session.signIn(SIGNED_IN))

    expect(await screen.findByText('Widget page')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/widgets/7')
    expect(router.state.location.search).toBe('?tab=2')
  })

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)'])(
    'ignores a next value of %s and goes to /',
    async (next) => {
      const { router, session } = renderRoutes(`/login?next=${encodeURIComponent(next)}`)
      await screen.findByRole('heading', { name: 'Sign in' })

      act(() => session.signIn(SIGNED_IN))

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Dashboard' }),
      ).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/')
      expect(router.state.location.search).toBe('')
    },
  )

  it('shows a protected page to a signed-in user', () => {
    renderRoutes('/widgets/7', { session: testSession(SIGNED_IN), protectedExtra })
    expect(screen.getByText('Widget page')).toBeInTheDocument()
  })
})

describe('public pages (AC-AUT-8)', () => {
  it('sends a signed-in visitor from /login to /', async () => {
    const { router } = renderRoutes('/login', { session: testSession(SIGNED_IN) })

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('sends a signed-in visitor to a safe next path', async () => {
    const { router } = renderRoutes('/login?next=%2Fwidgets%2F7', {
      session: testSession(SIGNED_IN),
      protectedExtra,
    })

    expect(await screen.findByText('Widget page')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/widgets/7')
  })

  it('shows the sign-in page to a signed-out visitor', () => {
    renderRoutes('/login')
    expect(signInHeading()).toBeInTheDocument()
  })

  it('still shows not found to a signed-out visitor', () => {
    renderRoutes('/nope')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})

describe('losing the session (AC-AUT-3)', () => {
  it('goes to /login when the session ends, and comes back to the page after signing in', async () => {
    const { router, session } = renderRoutes('/widgets/7', {
      session: testSession(SIGNED_IN),
      protectedExtra,
    })
    expect(screen.getByText('Widget page')).toBeInTheDocument()

    act(() => session.signOut())

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toBe('?next=%2Fwidgets%2F7')
  })
})

describe('reloading with a stored refresh token (R-AUT-5, AC-AUT-5)', () => {
  it('shows a loading screen, refreshes, then lands on the same page', async () => {
    refreshSucceeds()
    const { router } = renderRoutes('/widgets/7', { session: storedSession(), protectedExtra })

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
    expect(screen.queryByText('Widget page')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument()

    expect(await screen.findByText('Widget page')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/widgets/7')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-1')
  })

  it('also waits on the public pages, so the sign-in form never flashes', async () => {
    refreshSucceeds()
    renderRoutes('/login', { session: storedSession() })

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
  })

  it('goes to /login with the page remembered when the stored token is refused', async () => {
    server.use(
      http.post(apiUrl('/auth/token/refresh'), () =>
        HttpResponse.json(
          { status: 'failure', message: 'no', err_code: 'invalid_token' },
          { status: 401 },
        ),
      ),
    )
    const { router } = renderRoutes('/widgets/7', { session: storedSession(), protectedExtra })

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?next=%2Fwidgets%2F7')
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('offers a retry when the server cannot be reached, and keeps the token', async () => {
    server.use(http.post(apiUrl('/auth/token/refresh'), () => HttpResponse.error()))
    const { user } = renderRoutes('/widgets/7', { session: storedSession(), protectedExtra })

    expect(await screen.findByRole('heading', { name: /can.t reach/i })).toBeInTheDocument()
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-0')
    expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument()

    refreshSucceeds()
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Widget page')).toBeInTheDocument()
  })

  it('refreshes once even when the app renders twice', async () => {
    let calls = 0
    server.use(
      http.post(apiUrl('/auth/token/refresh'), async () => {
        calls += 1
        await delay(20)
        return HttpResponse.json({
          status: 'success',
          message: 'ok',
          data: { access: 'access-1', refresh: 'refresh-1' },
        })
      }),
    )
    const session = storedSession()
    renderRoutes('/', { session })
    renderRoutes('/', { session })

    await waitFor(() => expect(session.getSnapshot().status).toBe('signedIn'))
    expect(calls).toBe(1)
  })
})
