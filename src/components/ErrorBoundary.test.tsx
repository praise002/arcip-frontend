import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { reportError } from '@/lib/monitoring'

vi.mock('@/lib/monitoring', () => ({ reportError: vi.fn() }))

describe('a crashed page is reported', () => {
  it('sends the error to monitoring and still shows the recoverable page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const error = new Error('the page broke')
    function Bomb(): never {
      throw error
    }

    render(
      <MemoryRouter>
        <ErrorBoundary>
          <Bomb />
        </ErrorBoundary>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument()
    expect(reportError).toHaveBeenCalledWith(error)
    expect(screen.queryByText(/the page broke/)).not.toBeInTheDocument()
  })
})
