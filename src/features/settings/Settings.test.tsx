import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { REFRESH_KEY } from '@/lib/auth/session'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { failure, fakeSettings, schedule } from '@/test/fakeApi'
import { renderRoutes, SIGNED_IN, testSession } from '@/test/renderRoutes'
import { server } from '@/test/server'

const open = () => renderRoutes('/settings', { session: testSession(SIGNED_IN) })
const section = (name: string) => screen.findByRole('region', { name })

afterEach(() => vi.restoreAllMocks())

describe('settings: profile', () => {
  it('saves the profile', async () => {
    const state = fakeSettings()
    const { user } = open()
    const profile = await section('Profile')
    const first = within(profile).getByLabelText('First name')
    expect(first).toHaveValue('Ada')

    await user.clear(first)
    await user.type(first, 'Augusta')
    await user.type(within(profile).getByLabelText('Company (optional)'), 'Analytical Engines')
    await user.click(within(profile).getByRole('button', { name: 'Save profile' }))

    expect(await within(profile).findByRole('status')).toHaveTextContent('Profile saved.')
    expect(state.profilePatches).toEqual([
      { first_name: 'Augusta', last_name: 'Lovelace', company: 'Analytical Engines' },
    ])
  })

  it('checks the form before sending', async () => {
    const state = fakeSettings()
    const { user } = open()
    const profile = await section('Profile')
    await user.clear(within(profile).getByLabelText('First name'))

    await user.click(within(profile).getByRole('button', { name: 'Save profile' }))

    expect(await within(profile).findByText('Enter your first name')).toBeInTheDocument()
    expect(state.profilePatches).toHaveLength(0)
  })
})

describe('settings: schedule', () => {
  it(
    'shows the saved schedule, with no accessibility violations on the page',
    { timeout: 30_000 },
    async () => {
      fakeSettings(
        schedule({
          status: 'active',
          frequency: 'weekly',
          day_of_week: 'Friday',
          scheduled_time: '14:30:00',
        }),
      )
      const { container } = open()
      const box = await section('Schedule')

      expect(
        await within(box).findByLabelText('Research my competitors on a schedule'),
      ).toBeChecked()
      expect(within(box).getByLabelText('Day of the week')).toHaveValue('Friday')
      expect(within(box).getByLabelText('Time')).toHaveValue('14:30')
      await expectNoA11yViolations(container)
    },
  )

  it('turns the schedule on and saves the time', async () => {
    const state = fakeSettings()
    const { user } = open()
    const box = await section('Schedule')
    await user.click(await within(box).findByLabelText('Research my competitors on a schedule'))
    await user.selectOptions(within(box).getByLabelText('Day of the week'), 'Wednesday')

    await user.click(within(box).getByRole('button', { name: 'Save schedule' }))

    expect(await within(box).findByRole('status')).toHaveTextContent('Schedule saved.')
    expect(state.patches[0]).toMatchObject({
      status: 'active',
      frequency: 'weekly',
      day_of_week: 'Wednesday',
      scheduled_time: '09:00',
      timezone: 'UTC',
      alerts_enabled: true,
    })
  })

  it('hides the weekday for a daily schedule and does not send one', async () => {
    const state = fakeSettings()
    const { user } = open()
    const box = await section('Schedule')
    await user.selectOptions(await within(box).findByLabelText('How often'), 'daily')

    expect(within(box).queryByLabelText('Day of the week')).not.toBeInTheDocument()
    await user.click(within(box).getByRole('button', { name: 'Save schedule' }))

    await within(box).findByRole('status')
    expect(state.patches[0]).not.toHaveProperty('day_of_week')
    expect(state.patches[0]).toMatchObject({ frequency: 'daily' })
  })

  it('shows the server’s message when it refuses the schedule', async () => {
    fakeSettings()
    server.use(http.patch(apiUrl('/schedule'), () => failure(422, 'weekday_not_allowed')))
    const { user } = open()
    const box = await section('Schedule')

    await user.click(await within(box).findByRole('button', { name: 'Save schedule' }))

    expect(await within(box).findByRole('alert')).toHaveTextContent(
      'A daily schedule has no day of the week.',
    )
  })

  it('researches every competitor now', async () => {
    const state = fakeSettings()
    const { user } = open()
    const box = await section('Schedule')

    await user.click(
      await within(box).findByRole('button', { name: 'Research every competitor now' }),
    )

    expect(await within(box).findByText('Started 2 research runs.')).toBeInTheDocument()
    expect(state.runNow).toBe(1)
  })
})

describe('settings: security', () => {
  const fillPasswords = async (
    user: ReturnType<typeof open>['user'],
    confirm = 'Sunrise-42-Harbor!',
  ) => {
    const box = await section('Security')
    await user.type(within(box).getByLabelText('Current password'), 'Old-password-1!')
    await user.type(within(box).getByLabelText('New password'), 'Sunrise-42-Harbor!')
    await user.type(within(box).getByLabelText('Confirm new password'), confirm)
    return box
  }

  it('changes the password and keeps this session on the new tokens', async () => {
    const state = fakeSettings()
    const { user } = open()
    const box = await fillPasswords(user)

    await user.click(within(box).getByRole('button', { name: 'Change password' }))

    expect(await within(box).findByRole('status')).toHaveTextContent(
      /other devices were signed out/i,
    )
    expect(state.passwordBodies).toEqual([
      {
        current_password: 'Old-password-1!',
        new_password: 'Sunrise-42-Harbor!',
        confirm_new_password: 'Sunrise-42-Harbor!',
      },
    ])
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-new')
    expect(within(box).getByLabelText('Current password')).toHaveValue('')
  })

  it('does not call the server when the confirmation differs', async () => {
    const state = fakeSettings()
    const { user } = open()
    const box = await fillPasswords(user, 'Different-42-Harbor!')

    await user.click(within(box).getByRole('button', { name: 'Change password' }))

    expect(await within(box).findByText('The passwords do not match')).toBeInTheDocument()
    expect(state.passwordBodies).toHaveLength(0)
  })

  it('says when the current password is wrong', async () => {
    fakeSettings()
    server.use(
      http.post(apiUrl('/auth/change-password'), () => failure(400, 'invalid_current_password')),
    )
    const { user } = open()
    const box = await fillPasswords(user)

    await user.click(within(box).getByRole('button', { name: 'Change password' }))

    expect(await within(box).findByRole('alert')).toHaveTextContent(
      'Your current password is wrong.',
    )
  })
})

describe('settings: your data', () => {
  it('downloads the data as a JSON file', async () => {
    fakeSettings()
    const created: Blob[] = []
    // jsdom has no object URLs; add them to the real URL class, so `new URL` keeps working.
    Object.assign(URL, {
      createObjectURL: (blob: Blob) => {
        created.push(blob)
        return 'blob:test'
      },
      revokeObjectURL: () => undefined,
    })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const { user } = open()

    await user.click(await screen.findByRole('button', { name: 'Download my data' }))

    await waitFor(() => expect(click).toHaveBeenCalled())
    expect(JSON.parse(await created[0]!.text())).toEqual({ profile: { email: 'ada@example.com' } })
  })

  it('deletes the account after confirmation, signs out and explains how to restore it', async () => {
    const state = fakeSettings()
    const { user, router } = open()
    const box = await section('Your data')

    await user.click(within(box).getByRole('button', { name: 'Delete my account' }))
    expect(state.deleted).toBe(0)
    await user.click(screen.getByRole('button', { name: 'Yes, delete my account' }))

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(state.deleted).toBe(1)
    expect(screen.getByRole('status')).toHaveTextContent(/sign in before then to restore it/i)
    expect(router.state.location.pathname).toBe('/login')
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull()
  })

  it('cancelling the deletion changes nothing', async () => {
    const state = fakeSettings()
    const { user } = open()
    const box = await section('Your data')

    await user.click(within(box).getByRole('button', { name: 'Delete my account' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(state.deleted).toBe(0)
    expect(within(box).getByRole('button', { name: 'Delete my account' })).toBeInTheDocument()
  })
})
