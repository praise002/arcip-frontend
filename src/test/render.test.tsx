import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/render'

describe('renderWithProviders', () => {
  it('renders into the document so queries and jest-dom matchers work', () => {
    renderWithProviders(<button type="button">Save</button>)

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('returns a user-event instance that can click', async () => {
    let clicks = 0
    const { user } = renderWithProviders(
      <button type="button" onClick={() => (clicks += 1)}>
        Go
      </button>,
    )

    await user.click(screen.getByRole('button', { name: 'Go' }))

    expect(clicks).toBe(1)
  })
})
