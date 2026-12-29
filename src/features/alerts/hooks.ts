import { useQuery } from '@tanstack/react-query'
import { getData, getPage, PAGE_SIZE } from '@/lib/api/queries'
import type { Alert, AlertSummary } from '@/lib/api/types'

export const alertsKey = ['alerts'] as const

export function useAlerts(offset = 0, limit = PAGE_SIZE) {
  return useQuery({
    queryKey: [...alertsKey, 'list', { offset, limit }],
    queryFn: ({ signal }) => getPage<AlertSummary>('/alerts', { limit, offset }, signal),
  })
}

export function useAlert(id: string) {
  return useQuery({
    queryKey: [...alertsKey, id],
    queryFn: ({ signal }) => getData<Alert>(`/alerts/${id}`, undefined, signal),
  })
}
