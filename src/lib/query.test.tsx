import { useQuery } from '@tanstack/react-query'
import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { ApiError, api } from '@/lib/api/client'
import { createQueryClient, shouldRetry } from '@/lib/query'
import { apiUrl } from '@/test/handlers'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'

const failure = (status: number) => new ApiError({ status, errCode: 'x', message: '' })

describe('shouldRetry', () => {
  it('never retries a 4xx', () => {
    expect(shouldRetry(0, failure(404))).toBe(false)
    expect(shouldRetry(0, failure(422))).toBe(false)
    expect(shouldRetry(0, failure(429))).toBe(false)
  })

  it('retries a network error or a 5xx up to twice', () => {
    expect(shouldRetry(0, failure(0))).toBe(true)
    expect(shouldRetry(1, failure(503))).toBe(true)
    expect(shouldRetry(2, failure(503))).toBe(false)
  })
})

describe('createQueryClient', () => {
  it('refetches when the window regains focus', () => {
    expect(createQueryClient().getDefaultOptions().queries?.refetchOnWindowFocus).toBe(true)
  })
})

describe('renderWithProviders', () => {
  it('lets a component read the API through a query', async () => {
    server.use(
      http.get(apiUrl('/profile'), () =>
        HttpResponse.json({ status: 'success', message: 'ok', data: { first_name: 'Ada' } }),
      ),
    )
    function Name() {
      const { data } = useQuery({
        queryKey: ['profile'],
        queryFn: async () => (await api.get<{ first_name: string }>('/profile')).data,
      })
      return <p>{data ? `Hello ${data.first_name}` : 'Loading'}</p>
    }

    renderWithProviders(<Name />)

    expect(await screen.findByText('Hello Ada')).toBeInTheDocument()
  })
})
