import { act, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse, delay } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearPending, getPending } from '@/features/auth/pending'
import { REFRESH_KEY } from '@/lib/auth/session'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { renderRoutes } from '@/test/renderRoutes'
import { server } from '@/test/server'

const PASSWORD = 'Sunrise-42-Harbor!'

afterEach(() => clearPending())

function failure(status: number, err_code: string, message = 'nope') {
  return HttpResponse.json({ status: 'failure', message, err_code }, { status })
}

function loginSucceeds(capture?: (body: unknown) => void) {
  server.use(
    http.post(apiUrl('/auth/login'), async ({ request }) => {
      capture?.(await request.json())
      return HttpResponse.json({
        status: 'success',
        message: 'ok',
        data: { access: 'access-1', refresh: 'refresh-1', restored: false },
      })
    }),
  )
}

type Rendered = ReturnType<typeof renderRoutes>
async function fill(user: Rendered['user'], email = 'Ada@Example.com', password = PASSWORD) {
  if (email) await user.type(screen.getByLabelText('Email'), email)
  if (password) await user.type(screen.getByLabelText('Password'), password)
}

const submit = () => screen.getByRole('button', { name: 'Sign in' })

describe('login form (R-AUT-10, R-AUT-16)', () => {
  it('has labelled fields with the right autocomplete values', () => {
    renderRoutes('/login')

    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
  })

  it('links to registration', () => {
    renderRoutes('/login')
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  it('has no accessibility violations', async () => {
    const { container } = renderRoutes('/login')
    await expectNoA11yViolations(container)
  })

  it('shows field errors, focuses the first and sends nothing', async () => {
    const { user } = renderRoutes('/login')

    await user.click(submit())

    expect(await screen.findByText('Enter your email address')).toBeInTheDocument()
    expect(screen.getByText('Enter your password')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveFocus()
  })

  it('focuses the password when only the password is missing', async () => {
    const { user } = renderRoutes('/login')
    await fill(user, 'ada@example.com', '')

    await user.click(submit())

    expect(await screen.findByText('Enter your password')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveFocus()
  })
})

describe('signing in', () => {
  it('signs in, stores the refresh token and lands on the home page', async () => {
    let sent: unknown
    loginSucceeds((body) => (sent = body))
    const { user, router } = renderRoutes('/login')
    await fill(user, '  Ada@Example.com ')

    await user.click(submit())

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(sent).toEqual({ email: 'ada@example.com', password: PASSWORD })
    expect(router.state.location.pathname).toBe('/')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-1')
  })

  it('returns to the page the person was going to', async () => {
    loginSucceeds()
    const { user, router } = renderRoutes('/widgets/7?tab=2', {
      protectedExtra: [{ path: 'widgets/:id', element: <p>Widget page</p> }],
    })
    await screen.findByRole('heading', { name: 'Sign in' })
    await fill(user)

    await user.click(submit())

    expect(await screen.findByText('Widget page')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?tab=2')
  })

  it('keeps the password out of the URL and storage', async () => {
    loginSucceeds()
    const { user, router } = renderRoutes('/login')
    await fill(user)
    await user.click(submit())
    await screen.findByRole('heading', { name: 'Dashboard' })

    const where = router.state.location
    expect(`${where.pathname}${where.search}${where.hash}`).not.toContain('Sunrise')
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('Sunrise')
    expect(getPending()).toBeNull()
  })

  it('disables the button while the request is pending', async () => {
    server.use(
      http.post(apiUrl('/auth/login'), async () => {
        await delay(150)
        return HttpResponse.json({
          status: 'success',
          message: 'ok',
          data: { access: 'a', refresh: 'r', restored: false },
        })
      }),
    )
    const { user } = renderRoutes('/login')
    await fill(user)

    await user.click(submit())

    expect(submit()).toBeDisabled()
    await screen.findByRole('heading', { name: 'Dashboard' })
  })

  it('AC-AUT-14: wrong credentials show one generic message and keep the email', async () => {
    server.use(http.post(apiUrl('/auth/login'), () => failure(401, 'invalid_email_or_password')))
    const { user } = renderRoutes('/login')
    await fill(user, 'ada@example.com', 'Wrong-password-1!')

    await user.click(submit())

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Wrong email or password.')
    expect(alert.textContent).not.toMatch(/\b(email|password)\b.*\b(wrong|incorrect|unknown)\b/i)
    expect(screen.getByLabelText('Email')).toHaveValue('ada@example.com')
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.getByLabelText('Password')).toHaveFocus()
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('shows a network failure and lets the person try again', async () => {
    server.use(http.post(apiUrl('/auth/login'), () => HttpResponse.error()))
    const { user } = renderRoutes('/login')
    await fill(user)

    await user.click(submit())

    expect(await screen.findByRole('alert')).toHaveTextContent(/can't reach the server/i)
    expect(submit()).toBeEnabled()
    expect(screen.getByLabelText('Email')).toHaveValue('Ada@Example.com')
  })
})

describe('an account that is not verified (AC-AUT-15)', () => {
  const unverified = () =>
    server.use(http.post(apiUrl('/auth/login'), () => failure(403, 'account_not_verified')))

  it('offers to verify, sends a code and opens the verify page', async () => {
    unverified()
    let resent = 0
    let sent: unknown
    server.use(
      http.post(apiUrl('/auth/resend-otp'), async ({ request }) => {
        resent += 1
        sent = await request.json()
        return HttpResponse.json({ status: 'success', message: 'ok', data: null })
      }),
    )
    const { user, router } = renderRoutes('/login')
    await fill(user)
    await user.click(submit())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Verify your email address before signing in.',
    )
    await user.click(screen.getByRole('button', { name: 'Verify your email' }))

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument()
    expect(resent).toBe(1)
    expect(sent).toEqual({ email: 'ada@example.com' })
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    // The password is already known, so the verify page does not ask for it.
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    expect(getPending()).toEqual({ email: 'ada@example.com', password: PASSWORD })
    const where = router.state.location
    expect(`${where.pathname}${where.search}`).toBe('/verify-email')
    expect(JSON.stringify(where.state)).not.toContain('Sunrise')
  })

  it('starts the resend countdown on the verify page, since a code was just sent', async () => {
    unverified()
    server.use(
      http.post(apiUrl('/auth/resend-otp'), () =>
        HttpResponse.json({ status: 'success', message: 'ok', data: null }),
      ),
    )
    const { user } = renderRoutes('/login')
    await fill(user)
    await user.click(submit())
    await user.click(await screen.findByRole('button', { name: 'Verify your email' }))

    expect(await screen.findByRole('button', { name: /resend code in/i })).toBeDisabled()
  })

  it('stays on the login page and says so when the code cannot be sent', async () => {
    unverified()
    server.use(http.post(apiUrl('/auth/resend-otp'), () => failure(429, 'rate_limit_exceeded')))
    const { user, router } = renderRoutes('/login')
    await fill(user)
    await user.click(submit())
    await user.click(await screen.findByRole('button', { name: 'Verify your email' }))

    expect(await screen.findByText(/too many attempts/i)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(getPending()).toBeNull()
  })
})

describe('a disabled account (AC-AUT-16)', () => {
  it('shows the disabled-account message and no verify prompt', async () => {
    server.use(http.post(apiUrl('/auth/login'), () => failure(403, 'forbidden')))
    const { user } = renderRoutes('/login')
    await fill(user)

    await user.click(submit())

    expect(await screen.findByRole('alert')).toHaveTextContent(/can't sign in right now/i)
    expect(screen.queryByRole('button', { name: 'Verify your email' })).not.toBeInTheDocument()
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })
})

describe('rate limit (R-AUT-15, AC-AUT-24)', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  it('shows the message and disables submit for 30 seconds', async () => {
    server.use(http.post(apiUrl('/auth/login'), () => failure(429, 'rate_limit_exceeded')))
    const { user } = renderRoutes('/login')
    await fill(user)

    await user.click(submit())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many attempts. Try again in a minute.',
    )
    expect(submit()).toBeDisabled()
    act(() => vi.advanceTimersByTime(29_000))
    expect(submit()).toBeDisabled()
    act(() => vi.advanceTimersByTime(1_500))
    await waitFor(() => expect(submit()).toBeEnabled())
  })
})

describe('Continue with Google (R-AUT-11, AC-AUT-17)', () => {
  // jsdom cannot navigate; stop the click so the test only sees where the link points.
  const stopNavigation = (event: MouseEvent) => event.preventDefault()
  beforeEach(() => {
    sessionStorage.clear()
    document.addEventListener('click', stopNavigation)
  })
  afterEach(() => document.removeEventListener('click', stopNavigation))

  it('links to the backend Google URL', () => {
    renderRoutes('/login')
    expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute(
      'href',
      'http://api.test/api/v1/auth/google',
    )
  })

  it('remembers where the person was going before leaving for Google', async () => {
    const { user } = renderRoutes('/login?next=%2Fwidgets%2F7')
    await user.click(screen.getByRole('link', { name: 'Continue with Google' }))
    expect(sessionStorage.getItem('arcip.next')).toBe('/widgets/7')
  })

  it('does not remember an address on another site', async () => {
    const { user } = renderRoutes('/login?next=https%3A%2F%2Fevil.example')
    await user.click(screen.getByRole('link', { name: 'Continue with Google' }))
    expect(sessionStorage.getItem('arcip.next')).toBeNull()
  })

  it('is also offered on the registration page', () => {
    renderRoutes('/register')
    expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute(
      'href',
      'http://api.test/api/v1/auth/google',
    )
  })
})
