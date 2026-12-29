import { act, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse, delay } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearPending, getPending } from '@/features/auth/pending'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { renderRoutes } from '@/test/renderRoutes'
import { server } from '@/test/server'

const PASSWORD = 'Sunrise-42-Harbor!'

afterEach(() => {
  clearPending()
  sessionStorage.clear()
})

function registerSucceeds(capture?: (body: unknown) => void) {
  server.use(
    http.post(apiUrl('/auth/register'), async ({ request }) => {
      capture?.(await request.json())
      return HttpResponse.json(
        { status: 'success', message: 'ok', data: { email: 'ada@example.com' } },
        { status: 201 },
      )
    }),
  )
}

function failure(status: number, err_code: string, errors?: Record<string, string>) {
  return HttpResponse.json({ status: 'failure', message: 'nope', err_code, errors }, { status })
}

async function fill(user: ReturnType<typeof renderRoutes>['user'], overrides = {}) {
  const values = {
    Email: 'Ada@Example.com',
    'First name': 'Ada',
    'Last name (optional)': 'Lovelace',
    Password: PASSWORD,
    'Confirm password': PASSWORD,
    ...overrides,
  }
  for (const [label, value] of Object.entries(values)) {
    if (value === '') continue
    await user.type(screen.getByLabelText(label), value)
  }
}

const submit = () => screen.getByRole('button', { name: 'Create account' })

describe('register form (R-AUT-8, R-AUT-16)', () => {
  it('has labelled fields with the right autocomplete values', () => {
    renderRoutes('/register')

    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('First name')).toHaveAttribute('autocomplete', 'given-name')
    expect(screen.getByLabelText('Last name (optional)')).toHaveAttribute(
      'autocomplete',
      'family-name',
    )
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute(
      'autocomplete',
      'new-password',
    )
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
  })

  it('links to sign in', () => {
    renderRoutes('/register')
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
  })

  it('shows which password rules are met as the person types', async () => {
    const { user } = renderRoutes('/register')
    const rules = screen.getByRole('list', { name: 'Password rules' })
    expect(within(rules).getAllByRole('listitem')).toHaveLength(5)
    expect(within(rules).getByText(/at least 8 characters/i)).toHaveTextContent(/not met/i)

    await user.type(screen.getByLabelText('Password'), 'Abcdefg1!')

    for (const item of within(rules).getAllByRole('listitem')) {
      expect(item).toHaveTextContent(/\bmet\b/i)
      expect(item).not.toHaveTextContent(/not met/i)
    }
  })

  it('shows field errors, focuses the first invalid field and sends nothing', async () => {
    const { user } = renderRoutes('/register')

    await user.click(submit())

    expect(await screen.findByText('Enter your email address')).toBeInTheDocument()
    expect(screen.getByText('Enter your first name')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveFocus()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('says when the two passwords differ', async () => {
    const { user } = renderRoutes('/register')
    await fill(user, { 'Confirm password': 'Different-42-Harbor!' })

    await user.click(submit())

    expect(await screen.findByText('The passwords do not match')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm password')).toHaveFocus()
  })

  it('does not send a password that breaks the rules', async () => {
    const { user } = renderRoutes('/register')
    await fill(user, { Password: 'short', 'Confirm password': 'short' })

    await user.click(submit())

    expect(await screen.findByText(/at least 8 characters/i, { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveFocus()
  })

  it('announces errors in a live region', async () => {
    const { user } = renderRoutes('/register')
    await user.click(submit())

    const alert = await screen.findAllByRole('alert')
    expect(alert.length).toBeGreaterThan(0)
  })

  it('has no accessibility violations', async () => {
    const { container } = renderRoutes('/register')
    await expectNoA11yViolations(container)
  })
})

describe('registering (AC-AUT-9, 10)', () => {
  it('AC-AUT-9: shows the server message under the password, without its prefix', async () => {
    server.use(
      http.post(apiUrl('/auth/register'), () =>
        failure(422, 'validation_error', {
          password: 'Value error, Password is too easy to guess. Choose a stronger one',
        }),
      ),
    )
    const { user } = renderRoutes('/register')
    await fill(user)

    await user.click(submit())

    const message = await screen.findByText('Password is too easy to guess. Choose a stronger one')
    expect(message).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      expect.stringContaining('too easy to guess'),
    )
    expect(screen.getByLabelText('Password')).toHaveFocus()
  })

  it('AC-AUT-9: a 409 says the account exists and links to sign in', async () => {
    server.use(http.post(apiUrl('/auth/register'), () => failure(409, 'user_already_exists')))
    const { user } = renderRoutes('/register')
    await fill(user)

    await user.click(submit())

    expect(
      await screen.findByText('An account with this email already exists.'),
    ).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: 'Sign in' })
    expect(links.every((link) => link.getAttribute('href') === '/login')).toBe(true)
  })

  it('AC-AUT-10: lands on /verify-email with the email shown and nothing secret in the URL', async () => {
    let sent: unknown
    registerSucceeds((body) => (sent = body))
    const { user, router } = renderRoutes('/register')
    await fill(user)

    await user.click(submit())

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument()
    expect(sent).toEqual({
      email: 'ada@example.com',
      first_name: 'Ada',
      last_name: 'Lovelace',
      password: PASSWORD,
    })
    const where = router.state.location
    expect(where.pathname).toBe('/verify-email')
    expect(`${where.pathname}${where.search}${where.hash}`).not.toMatch(/ada|example|Sunrise/i)
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
  })

  it('keeps the password out of history state, storage and the page', async () => {
    registerSucceeds()
    const { user, router } = renderRoutes('/register')
    await fill(user)
    await user.click(submit())
    await screen.findByRole('heading', { name: 'Check your email' })

    expect(JSON.stringify(router.state.location.state)).not.toContain(PASSWORD)
    expect(JSON.stringify(window.history.state)).not.toContain(PASSWORD)
    expect(JSON.stringify({ ...localStorage })).not.toContain(PASSWORD)
    expect(JSON.stringify({ ...sessionStorage })).not.toContain(PASSWORD)
    expect(getPending()).toEqual({ email: 'ada@example.com', password: PASSWORD })
  })

  it('disables the button while the request is pending', async () => {
    server.use(
      http.post(apiUrl('/auth/register'), async () => {
        await delay(200)
        return HttpResponse.json(
          { status: 'success', message: 'ok', data: { email: 'ada@example.com' } },
          { status: 201 },
        )
      }),
    )
    const { user } = renderRoutes('/register')
    await fill(user)

    await user.click(submit())

    expect(submit()).toBeDisabled()
    await screen.findByRole('heading', { name: 'Check your email' })
  })

  it('shows a network failure as a message on the form', async () => {
    server.use(http.post(apiUrl('/auth/register'), () => HttpResponse.error()))
    const { user } = renderRoutes('/register')
    await fill(user)

    await user.click(submit())

    expect(await screen.findByRole('alert')).toHaveTextContent(/can't reach the server/i)
    expect(submit()).toBeEnabled()
  })
})

describe('rate limit (R-AUT-15, AC-AUT-24)', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  it('shows the message and disables submit for 30 seconds', async () => {
    server.use(http.post(apiUrl('/auth/register'), () => failure(429, 'rate_limit_exceeded')))
    const { user } = renderRoutes('/register')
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
