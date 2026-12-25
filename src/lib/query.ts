import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/lib/api/client'

const MAX_RETRIES = 2

/** A 4xx will not change by asking again; a network error or a 5xx might. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
  return failureCount < MAX_RETRIES
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: shouldRetry, refetchOnWindowFocus: true } },
  })
}
