import { act, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { REFRESH_KEY } from '@/lib/auth/session'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { renderRoutes, SIGNED_IN, testSession } from '@/test/renderRoutes'
import { server } from '@/test/server'

const ok = () => HttpResponse.json({ status: 'success', message: 'ok', data: null })

describe('app shell (R-AUT-13, R-AUT-14, R-AUT-19)', () => {
  it('shows the person’s name in the header and greets them', async () => {
    renderRoutes('/', { session: testSession(SIGNED_IN) })

    expect(await screen.findByRole('button', { name: 'Ada Lovelace' })).toBeInTheDocument()
    expect(await screen.findByText('Welcome, Ada.')).toBeInTheDocument()
  })

  it('has a skip link, a labelled main navigation and no accessibility violations', async () => {
    const { container } = renderRoutes('/', { session: testSession(SIGNED_IN) })
    await screen.findByRole('button', { name: 'Ada Lovelace' })

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    await expectNoA11yViolations(container)
  })

  it('AC-AUT-22: sign out calls /auth/logout with the refresh token, clears it and lands on /login', async () => {
    let bearer: string | null = null
    server.use(
      http.post(apiUrl('/auth/logout'), ({ request }) => {
        bearer = request.headers.get('Authorization')
        return ok()
      }),
    )
    const { user, router } = renderRoutes('/', { session: testSession(SIGNED_IN) })

    await user.click(await screen.findByRole('button', { name: 'Ada Lovelace' }))
    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(bearer).toBe('Bearer refresh-0')
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
    // A deliberate sign-out does not remember the page.
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toBe('')
  })

  it('AC-AUT-22: signs out even when the server call fails', async () => {
    server.use(http.post(apiUrl('/auth/logout'), () => HttpResponse.error()))
    const { user } = renderRoutes('/', { session: testSession(SIGNED_IN) })

    await user.click(await screen.findByRole('button', { name: 'Ada Lovelace' }))
    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('AC-AUT-23: sign out of all devices calls /auth/logout/all with the access token, then signs out', async () => {
    let bearer: string | null = null
    server.use(
      http.post(apiUrl('/auth/logout/all'), ({ request }) => {
        bearer = request.headers.get('Authorization')
        return ok()
      }),
    )
    const { user } = renderRoutes('/', { session: testSession(SIGNED_IN) })

    await user.click(await screen.findByRole('button', { name: 'Ada Lovelace' }))
    await user.click(screen.getByRole('button', { name: 'Sign out of all devices' }))

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(bearer).toBe('Bearer access-0')
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('closes the menu with Escape', async () => {
    const { user } = renderRoutes('/', { session: testSession(SIGNED_IN) })
    await user.click(await screen.findByRole('button', { name: 'Ada Lovelace' }))
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
  })

  it('AC-AUT-28: shows a dismissible notice once when a sign-in restored the account', async () => {
    const session = testSession()
    const { user } = renderRoutes('/', { session })
    act(() => session.signIn({ access: 'a', refresh: 'r', restored: true }))

    // The loading screen is a status too, so wait for the notice itself.
    const dismiss = await screen.findByRole('button', { name: 'Dismiss' })
    expect(screen.getByRole('status')).toHaveTextContent(
      'Your account was restored. Your schedule is paused; turn it back on in Settings.',
    )
    await user.click(dismiss)
    expect(screen.queryByText(/account was restored/i)).not.toBeInTheDocument()
  })

  it('AC-AUT-29: shows no notice for a normal sign-in, and never after a refresh', async () => {
    const session = testSession(SIGNED_IN)
    renderRoutes('/', { session })
    await screen.findByRole('button', { name: 'Ada Lovelace' })
    expect(screen.queryByText(/account was restored/i)).not.toBeInTheDocument()

    server.use(
      http.post(apiUrl('/auth/token/refresh'), () =>
        HttpResponse.json({
          status: 'success',
          message: 'ok',
          data: { access: 'a2', refresh: 'r2', restored: true },
        }),
      ),
    )
    await act(() => session.refresh())

    await waitFor(() => expect(session.getSnapshot().status).toBe('signedIn'))
    expect(session.getSnapshot().restored).toBe(false)
    expect(screen.queryByText(/account was restored/i)).not.toBeInTheDocument()
  })
})
