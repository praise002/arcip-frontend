import { screen, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/handlers'
import { expectNoA11yViolations } from '@/test/axe'
import { failure, fakeCatalog, product } from '@/test/fakeApi'
import { renderRoutes, SIGNED_IN, testSession } from '@/test/renderRoutes'
import { server } from '@/test/server'

const open = () => renderRoutes('/products', { session: testSession(SIGNED_IN) })

describe('products page', () => {
  it('shows an empty state with a way to add the first product', async () => {
    fakeCatalog()
    open()
    expect(await screen.findByRole('heading', { name: 'No products yet' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add your first product' })).toBeInTheDocument()
  })

  it('lists products, shows usage and has no accessibility violations', async () => {
    fakeCatalog({ products: [product()] })
    const { container } = open()

    const card = await screen.findByRole('region', { name: 'Acme CRM' })
    expect(within(card).getByRole('link', { name: 'https://acme.example/' })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    )
    expect(await screen.findByRole('meter', { name: /products: 1 of 1 used/i })).toBeInTheDocument()
    await expectNoA11yViolations(container)
  })

  it('adds a product and shows it in the list', async () => {
    const backend = fakeCatalog()
    const { user } = open()
    await user.click(await screen.findByRole('button', { name: 'Add your first product' }))

    await user.type(screen.getByLabelText('Product name'), 'Beta Mail')
    await user.type(screen.getByLabelText('Website (optional)'), 'https://beta.example')
    await user.click(screen.getByRole('button', { name: 'Add product' }))

    expect(await screen.findByRole('region', { name: 'Beta Mail' })).toBeInTheDocument()
    expect(backend.products.items[0]).toMatchObject({
      name: 'Beta Mail',
      website: 'https://beta.example',
      description: null,
    })
  })

  it('checks the form before sending, and focuses the first problem', async () => {
    fakeCatalog()
    const { user } = open()
    await user.click(await screen.findByRole('button', { name: 'Add your first product' }))
    await user.type(screen.getByLabelText('Website (optional)'), 'not a web address')

    await user.click(screen.getByRole('button', { name: 'Add product' }))

    expect(await screen.findByText('Enter a name')).toBeInTheDocument()
    expect(screen.getByText(/starting with https/i)).toBeInTheDocument()
    expect(screen.getByLabelText('Product name')).toHaveFocus()
  })

  it('shows the plan limit message when the server refuses another product', async () => {
    fakeCatalog()
    server.use(http.post(apiUrl('/products'), () => failure(403, 'product_limit_reached')))
    const { user } = open()
    await user.click(await screen.findByRole('button', { name: 'Add your first product' }))
    await user.type(screen.getByLabelText('Product name'), 'Beta Mail')

    await user.click(screen.getByRole('button', { name: 'Add product' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your plan does not allow more products.',
    )
  })

  it('edits a product', async () => {
    const backend = fakeCatalog({ products: [product()] })
    const { user } = open()
    const card = await screen.findByRole('region', { name: 'Acme CRM' })
    await user.click(within(card).getByRole('button', { name: 'Edit' }))

    const name = screen.getByLabelText('Product name')
    await user.clear(name)
    await user.type(name, 'Acme Suite')
    await user.click(screen.getByRole('button', { name: 'Save product' }))

    expect(await screen.findByRole('region', { name: 'Acme Suite' })).toBeInTheDocument()
    expect(backend.products.items[0]?.name).toBe('Acme Suite')
  })

  it('asks before deleting, and deletes on confirm', async () => {
    const backend = fakeCatalog({ products: [product()] })
    const { user } = open()
    const card = await screen.findByRole('region', { name: 'Acme CRM' })

    await user.click(within(card).getByRole('button', { name: 'Delete' }))
    expect(backend.products.items).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(await screen.findByRole('heading', { name: 'No products yet' })).toBeInTheDocument()
    expect(backend.products.items).toHaveLength(0)
  })

  it('cancelling the confirmation keeps the product', async () => {
    const backend = fakeCatalog({ products: [product()] })
    const { user } = open()
    const card = await screen.findByRole('region', { name: 'Acme CRM' })

    await user.click(within(card).getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(backend.products.items).toHaveLength(1)
    expect(within(card).getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })

  it('explains why a product with competitors cannot be deleted', async () => {
    fakeCatalog({
      products: [product()],
      competitors: [{ id: 'c1', product_id: 'p1', name: 'Rival' }],
    })
    const { user } = open()
    const card = await screen.findByRole('region', { name: 'Acme CRM' })

    await user.click(within(card).getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Delete this product's competitors first.",
    )
  })

  it('does not turn a javascript: website into a link', async () => {
    fakeCatalog({ products: [product({ website: 'javascript:alert(1)' })] })
    open()
    const card = await screen.findByRole('region', { name: 'Acme CRM' })
    expect(within(card).queryByRole('link')).not.toBeInTheDocument()
  })

  it('shows a failed load with a retry', async () => {
    server.use(http.get(apiUrl('/products'), () => failure(500, 'internal_server_error')))
    open()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
