import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { REFRESH_KEY } from '@/lib/auth/session'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { renderRoutes } from '@/test/renderRoutes'
import { server } from '@/test/server'

const ok = (data: unknown = null) => HttpResponse.json({ status: 'success', message: 'ok', data })
const fail = (status: number, err_code: string) =>
  HttpResponse.json({ status: 'failure', message: 'nope', err_code }, { status })

type Rendered = ReturnType<typeof renderRoutes>

async function toCodeStep(user: Rendered['user'], forgot = () => ok()) {
  server.use(http.post(apiUrl('/auth/forgot-password'), forgot))
  await user.type(screen.getByLabelText('Email'), 'Ada@Example.com')
  await user.click(screen.getByRole('button', { name: 'Send code' }))
  await screen.findByLabelText('Verification code')
}

async function toPasswordStep(user: Rendered['user']) {
  await toCodeStep(user)
  server.use(http.post(apiUrl('/auth/verify-reset-otp'), () => ok({ reset_token: 'reset-1' })))
  await user.type(screen.getByLabelText('Verification code'), '123456')
  await user.click(screen.getByRole('button', { name: 'Check code' }))
  await screen.findByLabelText('New password')
}

describe('forgot password (R-AUT-12, AC-AUT-20, 21)', () => {
  it('is reachable from the login page', () => {
    renderRoutes('/login')
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
      'href',
      '/forgot-password',
    )
  })

  it('has no accessibility violations', async () => {
    const { container } = renderRoutes('/forgot-password')
    await expectNoA11yViolations(container)
  })

  it('shows the same confirmation whether or not the account exists', async () => {
    const { user } = renderRoutes('/forgot-password')
    await toCodeStep(user)
    expect(screen.getByRole('status')).toHaveTextContent(
      'If an account exists for ada@example.com, we sent it a 6-digit code.',
    )
  })

  it('a wrong code shows the invalid_otp message', async () => {
    const { user } = renderRoutes('/forgot-password')
    await toCodeStep(user)
    server.use(http.post(apiUrl('/auth/verify-reset-otp'), () => fail(400, 'invalid_otp')))

    await user.type(screen.getByLabelText('Verification code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Check code' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('That code is wrong or has expired.')
  })

  it('a code the server rejects as a number also reads as a wrong code', async () => {
    const { user } = renderRoutes('/forgot-password')
    await toCodeStep(user)
    server.use(
      http.post(apiUrl('/auth/verify-reset-otp'), () =>
        HttpResponse.json(
          { status: 'failure', message: 'v', err_code: 'validation_error', errors: { otp: 'x' } },
          { status: 422 },
        ),
      ),
    )

    await user.type(screen.getByLabelText('Verification code'), '012345')
    await user.click(screen.getByRole('button', { name: 'Check code' }))

    expect(await screen.findByText('That code is wrong or has expired.')).toBeInTheDocument()
  })

  it('a right code opens the new-password step', async () => {
    const { user } = renderRoutes('/forgot-password')
    await toPasswordStep(user)
    expect(screen.getByLabelText('Confirm new password')).toBeInTheDocument()
  })

  it('mismatched passwords show an error without calling the backend', async () => {
    const { user } = renderRoutes('/forgot-password')
    await toPasswordStep(user)
    let called = 0
    server.use(
      http.post(apiUrl('/auth/reset-password'), () => {
        called += 1
        return ok()
      }),
    )

    await user.type(screen.getByLabelText('New password'), 'Sunrise-42-Harbor!')
    await user.type(screen.getByLabelText('Confirm new password'), 'Different-42-Harbor!')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByText('The passwords do not match')).toBeInTheDocument()
    expect(called).toBe(0)
  })

  it('a valid reset goes to /login with a notice and clears any stored refresh token', async () => {
    let sent: unknown
    const { user, router } = renderRoutes('/forgot-password')
    await toPasswordStep(user)
    localStorage.setItem(REFRESH_KEY, 'stale-token')
    server.use(
      http.post(apiUrl('/auth/reset-password'), async ({ request }) => {
        sent = await request.json()
        return ok()
      }),
    )

    await user.type(screen.getByLabelText('New password'), 'Sunrise-42-Harbor!')
    await user.type(screen.getByLabelText('Confirm new password'), 'Sunrise-42-Harbor!')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/password was changed/i)
    expect(router.state.location.pathname).toBe('/login')
    expect(sent).toEqual({
      reset_token: 'reset-1',
      new_password: 'Sunrise-42-Harbor!',
      confirm_new_password: 'Sunrise-42-Harbor!',
    })
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
    expect(JSON.stringify(router.state.location)).not.toContain('reset-1')
  })

  it('an expired reset token sends the person back to the first step', async () => {
    const { user } = renderRoutes('/forgot-password')
    await toPasswordStep(user)
    server.use(http.post(apiUrl('/auth/reset-password'), () => fail(401, 'invalid_token')))

    await user.type(screen.getByLabelText('New password'), 'Sunrise-42-Harbor!')
    await user.type(screen.getByLabelText('Confirm new password'), 'Sunrise-42-Harbor!')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/expired/i)
  })

  it('a 429 on the first step disables the button', async () => {
    const { user } = renderRoutes('/forgot-password')
    server.use(http.post(apiUrl('/auth/forgot-password'), () => fail(429, 'rate_limit_exceeded')))
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Send code' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts')
    expect(screen.getByRole('button', { name: 'Send code' })).toBeDisabled()
  })
})
