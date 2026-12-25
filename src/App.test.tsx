import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import App from '@/App'
import { renderWithProviders } from '@/test/render'

it('shows the product name as the page heading', () => {
  renderWithProviders(<App />)

  expect(screen.getByRole('heading', { level: 1, name: 'ARCIP' })).toBeInTheDocument()
})
