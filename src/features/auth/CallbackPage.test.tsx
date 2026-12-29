import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse, delay } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { REFRESH_KEY } from '@/lib/auth/session'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { renderRoutes } from '@/test/renderRoutes'
import { server } from '@/test/server'

beforeEach(() => sessionStorage.clear())

const protectedExtra = [{ path: 'widgets/:id', element: <p>Widget page</p> }]

function exchangeSucceeds(capture?: (body: unknown) => void, wait = 0) {
  server.use(
    http.post(apiUrl('/auth/token/exchange'), async ({ request }) => {
      capture?.(await request.json())
      if (wait) await delay(wait)
      return HttpResponse.json({
        status: 'success',
        message: 'ok',
        data: { access: 'access-1', refresh: 'refresh-1', restored: false },
      })
    }),
  )
}

function exchangeFails(err_code: string, status = 401) {
  server.use(
    http.post(apiUrl('/auth/token/exchange'), () =>
      HttpResponse.json({ status: 'failure', message: 'nope', err_code }, { status }),
    ),
  )
}

describe('Google callback: success (AC-AUT-18)', () => {
  it('exchanges the code once, signs in, clears the address bar and lands on /', async () => {
    const bodies: unknown[] = []
    exchangeSucceeds((body) => bodies.push(body))
    const { router } = renderRoutes('/auth/callback?code=abc&is_new=false')

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(bodies).toEqual([{ code: 'abc' }])
    expect(router.state.location.pathname).toBe('/')
    expect(router.state.location.search).toBe('')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-1')
  })

  it('shows a signing-in message while the exchange is pending, with the code already gone from the URL', async () => {
    exchangeSucceeds(undefined, 150)
    const { router } = renderRoutes('/auth/callback?code=abc')

    expect(screen.getByRole('status')).toHaveTextContent(/signing you in/i)
    await waitFor(() => expect(router.state.location.search).toBe(''))
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('returns to the page the person was going to, once', async () => {
    sessionStorage.setItem('arcip.next', '/widgets/7?tab=2')
    exchangeSucceeds()
    const { router } = renderRoutes('/auth/callback?code=abc', { protectedExtra })

    expect(await screen.findByText('Widget page')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/widgets/7')
    expect(router.state.location.search).toBe('?tab=2')
    expect(sessionStorage.getItem('arcip.next')).toBeNull()
  })

  it('ignores a saved path that points to another site', async () => {
    sessionStorage.setItem('arcip.next', 'https://evil.example')
    exchangeSucceeds()
    const { router } = renderRoutes('/auth/callback?code=abc')

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })
})

describe('Google callback: failure (AC-AUT-19)', () => {
  it('shows the mapped message for error=google_auth_failed, with a link to /login, and signs nobody in', async () => {
    let called = 0
    server.use(
      http.post(apiUrl('/auth/token/exchange'), () => {
        called += 1
        return HttpResponse.error()
      }),
    )
    renderRoutes('/auth/callback?error=google_auth_failed')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Google sign-in failed. Please try again.',
    )
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/login')
    expect(called).toBe(0)
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('shows the disabled-account message for error=forbidden', async () => {
    renderRoutes('/auth/callback?error=forbidden')
    expect(await screen.findByRole('alert')).toHaveTextContent(/can't sign in right now/i)
  })

  it('never shows text taken from the address bar', async () => {
    renderRoutes('/auth/callback?error=%3Cb%3Ehello%3C%2Fb%3E%20send%20money')
    const alert = await screen.findByRole('alert')
    expect(alert).not.toHaveTextContent(/hello|money/i)
    expect(alert).toHaveTextContent(/something went wrong/i)
  })

  it('shows the expired-link message when the exchange fails with invalid_login_code', async () => {
    exchangeFails('invalid_login_code')
    const { router } = renderRoutes('/auth/callback?code=old')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This sign-in has expired. Please try again.',
    )
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/login')
    expect(router.state.location.search).toBe('')
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('shows a network failure and offers the way back', async () => {
    server.use(http.post(apiUrl('/auth/token/exchange'), () => HttpResponse.error()))
    renderRoutes('/auth/callback?code=abc')

    expect(await screen.findByRole('alert')).toHaveTextContent(/can't reach the server/i)
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toBeInTheDocument()
  })

  it('says the link is not valid when there is neither a code nor an error', async () => {
    renderRoutes('/auth/callback')
    expect(await screen.findByRole('alert')).toHaveTextContent(/isn't valid|not valid/i)
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const { container } = renderRoutes('/auth/callback?error=google_auth_failed')
    await screen.findByRole('alert')
    await expectNoA11yViolations(container)
  })
})
