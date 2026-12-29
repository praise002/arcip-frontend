import { act, screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { adminSession } from '@/features/admin/session'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { adminUser, competitorSummary, failure, fakeAdmin, fakeResearch, job } from '@/test/fakeApi'
import { renderRoutes, SIGNED_IN, testSession } from '@/test/renderRoutes'
import { server } from '@/test/server'

const ADMIN_KEY = 'arcip.admin.refresh'

afterEach(() => {
  adminSession.signOut()
  localStorage.removeItem(ADMIN_KEY)
  localStorage.removeItem('arcip.admin.email')
})

function openAdmin(
  path: string,
  options: { signedIn?: boolean; session?: ReturnType<typeof testSession> } = {},
) {
  const rendered = renderRoutes(path, { session: options.session ?? testSession() })
  if (options.signedIn !== false) {
    act(() => adminSession.signIn({ access: 'admin-access-0', refresh: 'admin-refresh-0' }))
  }
  return rendered
}

describe('admin sign in', () => {
  it('sends a signed-out visitor to the admin sign-in page, not the app’s', async () => {
    fakeAdmin()
    const { router } = openAdmin('/admin/users', { signedIn: false })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Admin sign in' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/login')
  })

  it('signs in with the admin’s own tokens and shows the email in the header', async () => {
    fakeAdmin({ users: [adminUser()] })
    const { user } = openAdmin('/admin/login', { signedIn: false })
    await user.type(await screen.findByLabelText('Email'), 'Root@Example.com')
    await user.type(screen.getByLabelText('Password'), 'Admin-pass-42!')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Users' })).toBeInTheDocument()
    expect(localStorage.getItem(ADMIN_KEY)).toBe('admin-refresh-1')
    expect(localStorage.getItem('arcip.refresh')).toBeNull()
    expect(screen.getByText('root@example.com')).toBeInTheDocument()
  })

  it('shows one generic message for a wrong password', async () => {
    fakeAdmin()
    const { user } = openAdmin('/admin/login', { signedIn: false })
    await user.type(await screen.findByLabelText('Email'), 'root@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password.')
  })

  it('signing out ends only the admin session', async () => {
    fakeAdmin({ users: [adminUser()] })
    const userSession = testSession(SIGNED_IN)
    const { user } = openAdmin('/admin/users', { session: userSession })
    await screen.findByRole('heading', { level: 1, name: 'Users' })

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument()
    expect(localStorage.getItem(ADMIN_KEY)).toBeNull()
    expect(userSession.getSnapshot().status).toBe('signedIn')
  })
})

describe('two sessions in one browser', () => {
  it('admin requests carry only the admin token, app requests only the user token', async () => {
    const admin = fakeAdmin({ users: [adminUser()] })
    fakeResearch()
    const userSession = testSession(SIGNED_IN)
    const { router } = openAdmin('/admin/users', { session: userSession })
    await screen.findByRole('link', { name: 'grace@example.com' })

    expect(admin.seen.every((entry) => entry.auth === 'Bearer admin-access-0')).toBe(true)

    let appAuth: string | null = null
    server.use(
      http.get(apiUrl('/reports'), ({ request }) => {
        appAuth = request.headers.get('Authorization')
        return new Response(
          JSON.stringify({
            status: 'success',
            message: 'ok',
            data: [],
            meta: { total: 0, limit: 20, offset: 0 },
          }),
          { headers: { 'content-type': 'application/json' } },
        )
      }),
    )
    await act(() => router.navigate('/reports'))
    await screen.findByRole('heading', { name: 'No reports yet' })
    expect(appAuth).toBe('Bearer access-0')
  })

  it('a user who is not an admin cannot open admin pages', async () => {
    fakeAdmin()
    openAdmin('/admin/users', { session: testSession(SIGNED_IN), signedIn: false })
    expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument()
  })
})

describe('admin users', () => {
  it('lists users, filters by status and has no accessibility violations', async () => {
    fakeAdmin({
      users: [adminUser(), adminUser({ id: 'u2', email: 'alan@example.com', status: 'disabled' })],
    })
    const { user, container } = openAdmin('/admin/users')
    expect(await screen.findByRole('link', { name: 'grace@example.com' })).toHaveAttribute(
      'href',
      '/admin/users/u1',
    )
    expect(screen.getByRole('link', { name: 'alan@example.com' })).toBeInTheDocument()
    await expectNoA11yViolations(container)

    await user.selectOptions(screen.getByLabelText('Status'), 'disabled')

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'grace@example.com' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('link', { name: 'alan@example.com' })).toBeInTheDocument()
  })

  it('searches once the admin stops typing', async () => {
    fakeAdmin({ users: [adminUser(), adminUser({ id: 'u2', email: 'alan@example.com' })] })
    const { user } = openAdmin('/admin/users')
    await screen.findByRole('link', { name: 'grace@example.com' })

    await user.type(screen.getByLabelText('Search by name or email'), 'alan')

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'grace@example.com' })).not.toBeInTheDocument(),
    )
  })

  it('shows one user’s details', async () => {
    fakeAdmin({ users: [adminUser()] })
    openAdmin('/admin/users/u1')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Grace Hopper' }),
    ).toBeInTheDocument()
    const account = screen.getByRole('region', { name: 'Account' })
    expect(within(account).getByText('$1.23')).toBeInTheDocument()
    expect(within(account).getByText('password')).toBeInTheDocument()
  })

  it('disabling needs a reason, and sends it', async () => {
    const admin = fakeAdmin({ users: [adminUser()] })
    const { user } = openAdmin('/admin/users/u1')
    await user.click(await screen.findByRole('button', { name: 'Disable account' }))

    await user.click(screen.getByRole('button', { name: 'Disable account', hidden: false }))
    expect(await screen.findByText('Give a reason')).toBeInTheDocument()
    expect(admin.actions).toHaveLength(0)

    await user.type(screen.getByLabelText('Reason'), 'Abuse reports')
    await user.click(screen.getByRole('button', { name: 'Disable account' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Account disabled.')
    expect(admin.actions).toEqual([
      { path: 'disable', method: 'POST', body: { reason: 'Abuse reports' } },
    ])
    expect(await screen.findByRole('button', { name: 'Enable account' })).toBeInTheDocument()
  })

  it('changes the plan', async () => {
    const admin = fakeAdmin({ users: [adminUser()] })
    const { user } = openAdmin('/admin/users/u1')
    await user.selectOptions(await screen.findByLabelText('Plan'), 'paid')
    await user.click(screen.getByRole('button', { name: 'Change plan' }))
    expect(await screen.findByText('Plan changed.')).toBeInTheDocument()
    expect(admin.actions[0]).toEqual({ path: 'plan', method: 'PUT', body: { plan: 'paid' } })
  })

  it('asks before resetting runs', async () => {
    const admin = fakeAdmin({ users: [adminUser()] })
    const { user } = openAdmin('/admin/users/u1')
    await user.click(await screen.findByRole('button', { name: 'Reset run count' }))
    expect(admin.actions).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Reset run count' }))
    expect(await screen.findByText('Runs reset.')).toBeInTheDocument()
    expect(admin.actions[0]?.path).toBe('reset-runs')
  })

  it('shows the server’s message when an action is refused', async () => {
    fakeAdmin({ users: [adminUser()] })
    server.use(
      http.post(apiUrl('/admin/users/u1/revoke-sessions'), () => failure(403, 'forbidden')),
    )
    const { user } = openAdmin('/admin/users/u1')
    await user.click(await screen.findByRole('button', { name: 'Sign out everywhere' }))
    await user.click(screen.getByRole('button', { name: 'Sign out everywhere' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})

describe('admin logs, review, costs and audit', () => {
  it('lists research runs with their cost and sends the filters', async () => {
    const admin = fakeAdmin({
      logs: [job({ cost_usd: 0.1234, input_tokens: 10, output_tokens: 20, unpriced_calls: 1 })],
    })
    const { user } = openAdmin('/admin/logs')
    expect(await screen.findByText('$0.1234')).toBeInTheDocument()
    expect(screen.getByText('10 / 20')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Status'), 'failed')

    await waitFor(() =>
      expect(admin.actions.some((a) => a.path.includes('status=failed'))).toBe(true),
    )
  })

  const reviewRow = {
    id: 'r1',
    competitor: competitorSummary(),
    created_at: '2026-01-10T00:00:00Z',
    job_id: 'j1',
    rating: 1,
    comment: 'Wrong prices',
    reasons: ['low_rating'],
    sources_count: 3,
    user_id: 'u1',
    content: 'They <script>window.hacked=1</script> **cut** prices.',
  }

  it('shows the review queue with why each report is there', async () => {
    fakeAdmin({ review: [reviewRow] })
    openAdmin('/admin/review')
    expect(await screen.findByText('Low rating from the user')).toBeInTheDocument()
    expect(screen.getByText('Wrong prices')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Rival Inc' })).toHaveAttribute(
      'href',
      '/admin/review/r1',
    )
  })

  it('shows a report to review as markdown, never running markup in it', async () => {
    fakeAdmin({ review: [reviewRow] })
    openAdmin('/admin/review/r1')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rival Inc report' }),
    ).toBeInTheDocument()
    expect(screen.getByText('cut').tagName).toBe('STRONG')
    expect(document.querySelector('script')).toBeNull()
    expect(screen.getByText('Wrong prices')).toBeInTheDocument()
  })

  it('shows monthly and per-user costs', async () => {
    fakeAdmin()
    openAdmin('/admin/costs')
    expect(await screen.findByText('2026-01')).toBeInTheDocument()
    expect(screen.getByText('$12.50')).toBeInTheDocument()
    expect(await screen.findByText('grace@example.com')).toBeInTheDocument()
    expect(screen.getByText('$3.21')).toBeInTheDocument()
  })

  it('shows the audit log and can switch to the user log', async () => {
    fakeAdmin({
      audit: [
        {
          id: 'e1',
          action: 'admin.user_disabled',
          actor_email: 'root@example.com',
          actor_id: 'a1',
          target_type: 'user',
          target_id: 'u1',
          changed_fields: ['status'],
          created_at: '2026-01-10T00:00:00Z',
          ip: null,
          user_agent: null,
        },
      ],
    })
    const { user } = openAdmin('/admin/audit')
    expect(await screen.findByText('admin.user_disabled')).toBeInTheDocument()
    expect(screen.getByText('status')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'User actions' }))

    expect(await screen.findByRole('heading', { name: 'No entries match' })).toBeInTheDocument()
  })
})
