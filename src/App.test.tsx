import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import App from '@/App'
import { renderWithProviders } from '@/test/render'

it('starts a signed-out visitor on the home page', async () => {
  renderWithProviders(<App />)

  expect(
    await screen.findByRole('heading', { level: 1, name: /what your competitors are doing/i }),
  ).toBeInTheDocument()
})
