import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { expectNoA11yViolations } from '@/test/axe'
import { competitor, competitorSummary, fakeCatalog, product } from '@/test/fakeApi'
import { renderRoutes, SIGNED_IN, testSession } from '@/test/renderRoutes'

const open = (path: string) => renderRoutes(path, { session: testSession(SIGNED_IN) })

describe('competitors list', () => {
  it('asks for a product first when there is none', async () => {
    fakeCatalog()
    open('/competitors')
    expect(await screen.findByRole('heading', { name: 'Add a product first' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add competitor' })).not.toBeInTheDocument()
  })

  it('lists competitors with their product and status, and has no accessibility violations', async () => {
    fakeCatalog({
      products: [product()],
      competitors: [
        competitorSummary(),
        competitorSummary({ id: 'c2', name: 'Other Co', discovery_status: 'failed' }),
      ],
    })
    const { container } = open('/competitors')

    expect(await screen.findByRole('link', { name: 'Rival Inc' })).toHaveAttribute(
      'href',
      '/competitors/c1',
    )
    expect(screen.getAllByText('For Acme CRM')).toHaveLength(2)
    expect(screen.getByText('Ready')).toBeInTheDocument()
    expect(screen.getByText('No pages found')).toBeInTheDocument()
    await expectNoA11yViolations(container)
  })

  it('adds a competitor and opens its page while pages are being found', async () => {
    const backend = fakeCatalog({ products: [product()] })
    const { user, router } = open('/competitors')
    await user.click(await screen.findByRole('button', { name: 'Add your first competitor' }))

    await user.selectOptions(screen.getByLabelText('Product'), 'p1')
    await user.type(screen.getByLabelText('Competitor name'), 'Rival Inc')
    await user.type(screen.getByLabelText('Their website'), 'https://rival.example')
    await user.click(screen.getByRole('button', { name: 'Add competitor' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Rival Inc' })).toBeInTheDocument()
    expect(router.state.location.pathname).toMatch(/^\/competitors\/c/)
    expect(backend.competitors.items[0]).toMatchObject({
      name: 'Rival Inc',
      main_url: 'https://rival.example',
      product_id: 'p1',
    })
    expect(screen.getByRole('status')).toHaveTextContent(/finding their pricing/i)
  })

  it('checks the form before sending', async () => {
    fakeCatalog({ products: [product(), product({ id: 'p2', name: 'Second' })] })
    const { user } = open('/competitors')
    await user.click(await screen.findByRole('button', { name: 'Add competitor' }))

    await user.click(screen.getByRole('button', { name: 'Add competitor', hidden: false }))

    expect(await screen.findByText('Choose a product', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('Enter a name')).toBeInTheDocument()
    expect(screen.getByText('Enter their website')).toBeInTheDocument()
    expect(screen.getByLabelText('Product')).toHaveFocus()
  })
})

describe('competitor page', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  it('keeps checking while pages are being found, then shows them', async () => {
    const backend = fakeCatalog({
      products: [product()],
      competitors: [competitor({ discovery_status: 'discovering', sources: [] })],
    })
    open('/competitors/c1')
    expect(await screen.findByText('Finding pages…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Find pages again' })).toBeDisabled()

    backend.competitors.items[0] = competitor({ discovery_status: 'ready' })
    await act(() => vi.advanceTimersByTimeAsync(3100))

    expect(await screen.findByText('Ready')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'https://rival.example/pricing' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Find pages again' })).toBeEnabled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('explains a failed discovery and can try again', async () => {
    const backend = fakeCatalog({
      products: [product()],
      competitors: [competitor({ discovery_status: 'failed', sources: [] })],
    })
    const { user } = open('/competitors/c1')
    expect(await screen.findByText(/could not find pages/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Find pages again' }))

    await waitFor(() => expect(backend.calls.discover).toBe(1))
  })

  it('shows a source with a bad address as text, not a link', async () => {
    fakeCatalog({
      products: [product()],
      competitors: [
        competitor({
          sources: [
            {
              id: 's9',
              source_type: 'news',
              url: 'javascript:alert(1)',
              last_scraped_at: '2026-01-05T00:00:00Z',
              created_at: '2026-01-02T00:00:00Z',
            },
          ],
        }),
      ],
    })
    open('/competitors/c1')
    const sources = await screen.findByRole('region', { name: 'Sources' })
    expect(within(sources).queryByRole('link')).not.toBeInTheDocument()
    expect(within(sources).getByText('javascript:alert(1)')).toBeInTheDocument()
  })

  it('edits the competitor', async () => {
    const backend = fakeCatalog({ products: [product()], competitors: [competitor()] })
    const { user } = open('/competitors/c1')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))

    const name = screen.getByLabelText('Competitor name')
    await user.clear(name)
    await user.type(name, 'Rival Group')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rival Group' }),
    ).toBeInTheDocument()
    expect(backend.competitors.items[0]?.name).toBe('Rival Group')
  })

  it('deletes after confirmation and goes back to the list', async () => {
    const backend = fakeCatalog({
      products: [product()],
      competitors: [competitor()],
    })
    const { user, router } = open('/competitors/c1')
    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/competitors'))
    // Wait for the list to load, so none of its requests run on into the next test.
    expect(await screen.findByText('No competitors yet')).toBeInTheDocument()
    expect(backend.competitors.items).toHaveLength(0)
  })

  it('shows not found for a competitor that does not exist', async () => {
    fakeCatalog({ products: [product()] })
    open('/competitors/nope')
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't find that/i)
  })
})
