import { screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { failure, fakeResearch, report, reportSummary } from '@/test/fakeApi'
import { renderRoutes, SIGNED_IN, testSession } from '@/test/renderRoutes'
import { server } from '@/test/server'

const open = (path: string) => renderRoutes(path, { session: testSession(SIGNED_IN) })

describe('reports list', () => {
  it('lists reports with delivery status, and has no accessibility violations', async () => {
    fakeResearch({
      reports: [report(), report({ id: 'r2', delivery_status: 'sent', status: 'completed' })],
    })
    const { container } = open('/reports')

    expect(await screen.findAllByRole('link', { name: 'Rival Inc' })).toHaveLength(2)
    expect(screen.getByText('Not emailed')).toBeInTheDocument()
    expect(screen.getByText('Emailed')).toBeInTheDocument()
    await expectNoA11yViolations(container)
  })

  it('has an empty state that points at competitors', async () => {
    fakeResearch()
    open('/reports')
    expect(await screen.findByRole('heading', { name: 'No reports yet' })).toBeInTheDocument()
  })

  it('searches once the person stops typing, and says when nothing matches', async () => {
    const research = fakeResearch({ reports: [report()] })
    const { user } = open('/reports')
    await screen.findByRole('link', { name: 'Rival Inc' })

    await user.type(screen.getByLabelText('Search reports'), 'zzz')

    expect(
      await screen.findByRole('heading', { name: 'No reports match your search' }),
    ).toBeInTheDocument()
    // Typed three letters, but only the settled word was sent.
    expect(research.calls.queries.filter((q) => q !== '')).toEqual(['zzz'])
  })

  it('pages through a long list', async () => {
    fakeResearch({
      reports: Array.from({ length: 25 }, (_, index) =>
        reportSummary({
          id: `r${index}`,
          competitor: { ...reportSummary().competitor, name: `Rival ${index}` },
        }),
      ),
    })
    const { user } = open('/reports')
    expect(await screen.findByText('1–20 of 25')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(await screen.findByText('21–25 of 25')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  })

  it('shows a failed load with a retry', async () => {
    server.use(http.get(apiUrl('/reports'), () => failure(500, 'internal_server_error')))
    open('/reports')
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})

describe('report page', () => {
  it('shows the report as markdown and its details, with no accessibility violations', async () => {
    fakeResearch({ reports: [report()] })
    const { container } = open('/reports/r1')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rival Inc report' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Rival Inc' })).toBeInTheDocument()
    expect(screen.getByText('cut prices').tagName).toBe('STRONG')
    expect(screen.getByText(/4 sources/)).toBeInTheDocument()
    await expectNoA11yViolations(container)
  })

  it('never runs markup inside a report', async () => {
    fakeResearch({
      reports: [
        report({ content: 'Hi <script>window.hacked = 1</script> [x](javascript:alert(1))' }),
      ],
    })
    const { container } = open('/reports/r1')
    await screen.findByRole('heading', { level: 1 })
    expect(container.querySelector('script')).toBeNull()
    expect(screen.queryByRole('link', { name: 'x' })).not.toBeInTheDocument()
  })

  it('rates a report once, then shows the rating', async () => {
    const research = fakeResearch({ reports: [report()] })
    const { user } = open('/reports/r1')
    await screen.findByRole('form', { name: 'Rate this report' })

    await user.click(screen.getByRole('button', { name: 'Send rating' }))
    expect(await screen.findByText('Choose a rating from 1 to 5')).toBeInTheDocument()
    expect(research.calls.rated).toHaveLength(0)

    await user.click(screen.getByLabelText(/4\s*out of 5/))
    await user.type(screen.getByLabelText('Comment (optional)'), 'Useful')
    await user.click(screen.getByRole('button', { name: 'Send rating' }))

    expect(await screen.findByRole('region', { name: 'Your rating' })).toHaveTextContent(
      '4 out of 5',
    )
    expect(research.calls.rated).toEqual([{ rating: 4, comment: 'Useful' }])
    expect(screen.queryByRole('form', { name: 'Rate this report' })).not.toBeInTheDocument()
  })

  it('shows an existing rating instead of the form', async () => {
    fakeResearch({
      reports: [
        report({
          feedback: { id: 'f', rating: 5, comment: 'Great', created_at: '2026-01-11T00:00:00Z' },
        }),
      ],
    })
    open('/reports/r1')
    expect(await screen.findByRole('region', { name: 'Your rating' })).toHaveTextContent('Great')
  })

  it('emails the report on request', async () => {
    const research = fakeResearch({ reports: [report()] })
    const { user } = open('/reports/r1')

    await user.click(await screen.findByRole('button', { name: 'Email me this report' }))

    expect(await screen.findByRole('status')).toHaveTextContent(/emailing this report/i)
    expect(research.calls.resend).toBe(1)
  })

  it('does not offer to email a report that was already sent', async () => {
    fakeResearch({ reports: [report({ delivery_status: 'sent' })] })
    open('/reports/r1')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('button', { name: 'Email me this report' })).not.toBeInTheDocument()
  })

  it('explains a refused resend', async () => {
    fakeResearch({ reports: [report()] })
    server.use(http.post(apiUrl('/reports/r1/resend'), () => failure(409, 'report_not_resendable')))
    const { user } = open('/reports/r1')

    await user.click(await screen.findByRole('button', { name: 'Email me this report' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/already emailed/i)
  })

  it('says so for a report that failed, with no rating form', async () => {
    fakeResearch({ reports: [report({ status: 'failed', content: '' })] })
    open('/reports/r1')
    expect(await screen.findByText(/could not be written/i)).toBeInTheDocument()
    expect(screen.queryByRole('form', { name: 'Rate this report' })).not.toBeInTheDocument()
  })

  it('shows not found for a report that does not exist', async () => {
    fakeResearch()
    open('/reports/nope')
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/couldn't find that/i))
  })
})
