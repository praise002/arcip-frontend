import { act, screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { competitor, failure, fakeCatalog, fakeResearch, job, product } from '@/test/fakeApi'
import { renderRoutes, SIGNED_IN, testSession } from '@/test/renderRoutes'
import { server } from '@/test/server'

const open = (path: string) => renderRoutes(path, { session: testSession(SIGNED_IN) })

describe('running research', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  it('triggers a run, follows it, and links to the report when it is done', async () => {
    fakeCatalog({ products: [product()], competitors: [competitor()] })
    const research = fakeResearch()
    const { user } = open('/competitors/c1')

    await user.click(await screen.findByRole('button', { name: 'Run research now' }))

    expect(await screen.findByText('Waiting to start')).toBeInTheDocument()
    expect(research.calls.trigger).toEqual([{ competitor_id: 'c1' }])

    research.jobs.items[0]!.status = 'running'
    await act(() => vi.advanceTimersByTimeAsync(2600))
    expect(await screen.findByText('Researching…')).toBeInTheDocument()

    research.jobs.items[0]!.status = 'completed'
    await act(() => vi.advanceTimersByTimeAsync(2600))
    expect(await screen.findByText('Done')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View the report' })).toHaveAttribute(
      'href',
      '/reports',
    )
  })

  it('says a failed run was not counted', async () => {
    fakeCatalog({ products: [product()], competitors: [competitor()] })
    const research = fakeResearch()
    const { user } = open('/competitors/c1')
    await user.click(await screen.findByRole('button', { name: 'Run research now' }))
    await screen.findByText('Waiting to start')

    research.jobs.items[0]!.status = 'failed'
    await act(() => vi.advanceTimersByTimeAsync(2600))

    expect(await screen.findByText('Failed')).toBeInTheDocument()
    expect(screen.getByText(/was not counted/i)).toBeInTheDocument()
  })

  it('cannot start while the competitor’s pages are still being found', async () => {
    fakeCatalog({
      products: [product()],
      competitors: [competitor({ discovery_status: 'discovering', sources: [] })],
    })
    fakeResearch()
    open('/competitors/c1')
    expect(await screen.findByRole('button', { name: 'Run research now' })).toBeDisabled()
  })

  it('shows the server’s message when the plan refuses another run', async () => {
    fakeCatalog({ products: [product()], competitors: [competitor()] })
    fakeResearch()
    server.use(
      http.post(apiUrl('/research/trigger'), () =>
        failure(403, 'insufficient_permission', 'You have used all your research runs this month'),
      ),
    )
    const { user } = open('/competitors/c1')

    await user.click(await screen.findByRole('button', { name: 'Run research now' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You have used all your research runs this month',
    )
  })
})

describe('research page', () => {
  it('lists runs with their status, and has no accessibility violations', async () => {
    fakeResearch({
      jobs: [job(), job({ id: 'j2', status: 'completed', job_type: 'scheduled' })],
    })
    const { container } = open('/research')

    expect(await screen.findByText('Waiting to start')).toBeInTheDocument()
    expect(screen.getByText('Done')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Rival Inc' })).toHaveLength(2)
    expect(screen.getByText(/Scheduled ·/)).toBeInTheDocument()
    expect(await screen.findByRole('meter', { name: /research runs/i })).toBeInTheDocument()
    await expectNoA11yViolations(container)
  })

  it('has an empty state that points at competitors', async () => {
    fakeResearch()
    open('/research')
    expect(await screen.findByRole('heading', { name: 'No research yet' })).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Choose a competitor' })).toHaveAttribute(
        'href',
        '/competitors',
      ),
    )
  })
})
