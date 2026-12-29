import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ErrorState } from '@/components/ErrorState'

/** Shows a loading line, an error with retry, or the data. */
export function QueryBoundary<T>({
  query,
  children,
  label = 'Loading…',
}: {
  query: UseQueryResult<T>
  children: (data: T) => ReactNode
  label?: string
}) {
  if (query.isPending) {
    return (
      <p role="status" className="text-neutral-600">
        {label}
      </p>
    )
  }
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  return <>{children(query.data)}</>
}
