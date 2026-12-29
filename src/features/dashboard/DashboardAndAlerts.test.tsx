import { screen, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { alertSummary, failure, fakeAlerts, fakeResearch, job, report } from '@/test/fakeApi'
import { renderRoutes, SIGNED_IN, testSession } from '@/test/renderRoutes'
import { server } from '@/test/server'

const open = (path: string) => renderRoutes(path, { session: testSession(SIGNED_IN) })

describe('dashboard', () => {
  it('shows the latest reports, alerts and research, and the plan usage', async () => {
    fakeResearch({ reports: [report()], jobs: [job({ status: 'running' })] })
    fakeAlerts([alertSummary()])
    const { container } = open('/')

    const reports = await screen.findByRole('region', { name: 'Latest reports' })
    expect(await within(reports).findByRole('link', { name: 'Rival Inc' })).toHaveAttribute(
      'href',
      '/reports/r1',
    )
    const alerts = screen.getByRole('region', { name: 'Recent alerts' })
    expect(await within(alerts).findByRole('link', { name: 'Rival Inc' })).toHaveAttribute(
      'href',
      '/alerts/a1',
    )
    expect(within(alerts).getByText('Pricing')).toBeInTheDocument()
    const research = screen.getByRole('region', { name: 'Recent research' })
    expect(await within(research).findByText('Researching…')).toBeInTheDocument()
    expect(await screen.findByRole('region', { name: 'Plan usage' })).toBeInTheDocument()
    await expectNoA11yViolations(container)
  })

  it('has friendly empty sections', async () => {
    open('/')
    expect(await screen.findByText(/no reports yet/i)).toBeInTheDocument()
    expect(screen.getByText(/nothing has changed/i)).toBeInTheDocument()
    expect(screen.getByText('No research yet.')).toBeInTheDocument()
  })

  it('one failing section does not take the page down', async () => {
    server.use(http.get(apiUrl('/alerts'), () => failure(500, 'internal_server_error')))
    open('/')
    const alerts = await screen.findByRole('region', { name: 'Recent alerts' })
    expect(await within(alerts).findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Latest reports' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
  })
})

describe('alerts', () => {
  it('lists alerts and has no accessibility violations', async () => {
    fakeAlerts([alertSummary(), alertSummary({ id: 'a2', signal_type: 'news' })])
    const { container } = open('/alerts')
    expect(await screen.findAllByRole('link', { name: 'Rival Inc' })).toHaveLength(2)
    expect(screen.getByText('News')).toBeInTheDocument()
    await expectNoA11yViolations(container)
  })

  it('has an empty state', async () => {
    fakeAlerts()
    open('/alerts')
    expect(await screen.findByRole('heading', { name: 'No alerts yet' })).toBeInTheDocument()
  })

  it('shows one alert as plain text with a safe source link', async () => {
    fakeAlerts([alertSummary({ content: 'Hi <script>window.hacked = 1</script>' })])
    const { container } = open('/alerts/a1')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Alert: Rival Inc' }),
    ).toBeInTheDocument()
    expect(container.querySelector('script')).toBeNull()
    expect(screen.getByText(/<script>/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'https://rival.example/pricing' })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    )
  })

  it('shows a source with a bad address as text', async () => {
    fakeAlerts([alertSummary({ source_url: 'javascript:alert(1)' })])
    open('/alerts/a1')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('link', { name: /javascript/ })).not.toBeInTheDocument()
    expect(screen.getByText('javascript:alert(1)')).toBeInTheDocument()
  })
})
