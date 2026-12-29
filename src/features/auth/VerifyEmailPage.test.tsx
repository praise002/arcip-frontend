import { act, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearPending, setPending } from '@/features/auth/pending'
import { REFRESH_KEY } from '@/lib/auth/session'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { renderRoutes } from '@/test/renderRoutes'
import { server } from '@/test/server'

const PASSWORD = 'Sunrise-42-Harbor!'

afterEach(() => clearPending())

function failure(status: number, err_code: string) {
  return HttpResponse.json({ status: 'failure', message: 'nope', err_code }, { status })
}

function verifySucceeds(capture?: (body: unknown) => void) {
  server.use(
    http.post(apiUrl('/auth/verify-email'), async ({ request }) => {
      capture?.(await request.json())
      return HttpResponse.json({
        status: 'success',
        message: 'ok',
        data: { access: 'access-1', refresh: 'refresh-1', restored: false },
      })
    }),
  )
}

/** Arrives the way registration leaves: email in the route state, password in memory. */
function renderVerify(options: { state?: object; password?: boolean } = {}) {
  const state = options.state ?? { email: 'ada@example.com', sentAt: Date.now() }
  if (options.password !== false) setPending({ email: 'ada@example.com', password: PASSWORD })
  return renderRoutes({ pathname: '/verify-email', state })
}

const verify = () => screen.getByRole('button', { name: 'Verify email' })
const code = () => screen.getByLabelText('Verification code')
const resend = () => screen.getByRole('button', { name: /resend code/i })

describe('verify page (R-AUT-9, R-AUT-16)', () => {
  it('shows the email and a numeric one-time-code field', () => {
    renderVerify()

    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    expect(code()).toHaveAttribute('autocomplete', 'one-time-code')
    expect(code()).toHaveAttribute('inputmode', 'numeric')
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
  })

  it('accepts a pasted code with spaces and strips everything but digits', async () => {
    const { user } = renderVerify()

    await user.click(code())
    await user.paste('12 34-56abc789')

    expect(code()).toHaveValue('123456')
  })

  it('has no accessibility violations', async () => {
    const { container } = renderVerify()
    await expectNoA11yViolations(container)
  })

  it('asks for a six digit code before sending anything', async () => {
    const { user } = renderVerify()
    await user.type(code(), '123')

    await user.click(verify())

    expect(await screen.findByText('Enter the 6-digit code')).toBeInTheDocument()
    expect(code()).toHaveFocus()
  })
})

describe('verifying (AC-AUT-11, 12)', () => {
  it('AC-AUT-11: a correct code signs the user in and lands on /', async () => {
    let sent: unknown
    verifySucceeds((body) => (sent = body))
    const { user, router } = renderVerify()

    await user.type(code(), '123456')
    await user.click(verify())

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(sent).toEqual({ email: 'ada@example.com', otp: 123456, password: PASSWORD })
    expect(router.state.location.pathname).toBe('/')
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-1')
  })

  it('forgets the registration password once it has been used', async () => {
    verifySucceeds()
    const { user } = renderVerify()
    await user.type(code(), '123456')
    await user.click(verify())
    await screen.findByRole('heading', { name: 'Dashboard' })

    const { getPending } = await import('@/features/auth/pending')
    expect(getPending()).toBeNull()
  })

  it('AC-AUT-11: a wrong code shows the invalid_otp message and keeps the email', async () => {
    server.use(http.post(apiUrl('/auth/verify-email'), () => failure(400, 'invalid_otp')))
    const { user } = renderVerify()

    await user.type(code(), '000000')
    await user.click(verify())

    expect(await screen.findByRole('alert')).toHaveTextContent('That code is wrong or has expired.')
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    expect(code()).toHaveFocus()
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('shows the wrong-code message when the server rejects the number itself (422 on otp)', async () => {
    // Codes are 100000 to 999999, so the server answers a code like 012345 with a 422 keyed
    // `otp` and its own validation text, not with `invalid_otp`.
    server.use(
      http.post(apiUrl('/auth/verify-email'), () =>
        HttpResponse.json(
          {
            status: 'failure',
            message: 'Validation error',
            err_code: 'validation_error',
            errors: { otp: 'Input should be greater than or equal to 100000' },
          },
          { status: 422 },
        ),
      ),
    )
    const { user } = renderVerify()

    await user.type(code(), '012345')
    await user.click(verify())

    expect(await screen.findByText('That code is wrong or has expired.')).toBeInTheDocument()
    expect(screen.queryByText(/some fields need attention/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/greater than or equal/i)).not.toBeInTheDocument()
    expect(code()).toHaveFocus()
    expect(code()).toHaveAccessibleDescription('That code is wrong or has expired.')
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
  })

  it('AC-AUT-12: after a reload it asks for the password as well as the code', async () => {
    let sent: unknown
    verifySucceeds((body) => (sent = body))
    // A reload keeps the email in history state but empties memory, so there is no password.
    const { user } = renderVerify({ password: false })

    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.getByText(/enter the password you chose/i)).toBeInTheDocument()

    await user.type(code(), '123456')
    await user.click(verify())
    expect(await screen.findByText('Enter your password')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveFocus()

    await user.type(screen.getByLabelText('Password'), PASSWORD)
    await user.click(verify())

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(sent).toEqual({ email: 'ada@example.com', otp: 123456, password: PASSWORD })
  })

  it('asks for the email too when the page is opened with no state at all', async () => {
    let sent: unknown
    verifySucceeds((body) => (sent = body))
    const { user } = renderVerify({ state: {}, password: false })

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Password'), PASSWORD)
    await user.type(code(), '123456')
    await user.click(verify())

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(sent).toMatchObject({ email: 'ada@example.com' })
  })

  it('a 429 shows the rate-limit message and disables submit', async () => {
    server.use(http.post(apiUrl('/auth/verify-email'), () => failure(429, 'rate_limit_exceeded')))
    const { user } = renderVerify()
    await user.type(code(), '123456')

    await user.click(verify())

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts')
    expect(verify()).toBeDisabled()
  })
})

describe('resending the code (R-AUT-9, AC-AUT-13)', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  const resendOk = (count: { n: number }) =>
    server.use(
      http.post(apiUrl('/auth/resend-otp'), () => {
        count.n += 1
        return HttpResponse.json({ status: 'success', message: 'ok', data: null })
      }),
    )

  it('is disabled with a countdown for 2 minutes after the registration code was sent', () => {
    renderVerify({ state: { email: 'ada@example.com', sentAt: Date.now() } })

    expect(resend()).toBeDisabled()
    expect(resend()).toHaveTextContent('2:00')
    expect(screen.getByText(/up to 3 codes an hour/i)).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(61_000))
    expect(resend()).toHaveTextContent('0:59')
    expect(resend()).toBeDisabled()
  })

  it('is available straight away when no code was just sent', () => {
    renderVerify({ state: { email: 'ada@example.com' } })
    expect(resend()).toBeEnabled()
  })

  it('counts from when the code was sent, not from when the page was opened', () => {
    renderVerify({ state: { email: 'ada@example.com', sentAt: Date.now() - 119_000 } })
    expect(resend()).toHaveTextContent('0:01')
  })

  it('calls resend once per click, then waits 2 minutes again', async () => {
    const count = { n: 0 }
    resendOk(count)
    const { user } = renderVerify({ state: { email: 'ada@example.com' } })

    await user.click(resend())

    await waitFor(() => expect(count.n).toBe(1))
    expect(await screen.findByText(/a new code is on its way/i)).toBeInTheDocument()
    expect(resend()).toBeDisabled()
    expect(resend()).toHaveTextContent('2:00')

    await user.click(resend())
    expect(count.n).toBe(1)

    act(() => vi.advanceTimersByTime(121_000))
    await waitFor(() => expect(resend()).toBeEnabled())
  })

  it('sends the email in the request', async () => {
    let sent: unknown
    server.use(
      http.post(apiUrl('/auth/resend-otp'), async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({ status: 'success', message: 'ok', data: null })
      }),
    )
    const { user } = renderVerify({ state: { email: 'ada@example.com' } })

    await user.click(resend())

    await waitFor(() => expect(sent).toEqual({ email: 'ada@example.com' }))
  })

  it('a 429 on resend shows the message and disables the button for 30 seconds', async () => {
    server.use(http.post(apiUrl('/auth/resend-otp'), () => failure(429, 'rate_limit_exceeded')))
    const { user } = renderVerify({ state: { email: 'ada@example.com' } })

    await user.click(resend())

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts')
    expect(resend()).toBeDisabled()
    act(() => vi.advanceTimersByTime(31_000))
    await waitFor(() => expect(resend()).toBeEnabled())
  })
})
