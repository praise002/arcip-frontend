import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api/client'
import { getData, getPage, PAGE_SIZE } from '@/lib/api/queries'
import type { Feedback, Report, ReportSummary } from '@/lib/api/types'

export const reportsKey = ['reports'] as const

export function useReports(search: string, offset = 0) {
  return useQuery({
    queryKey: [...reportsKey, 'list', { search, offset }],
    queryFn: ({ signal }) =>
      getPage<ReportSummary>(
        '/reports',
        { limit: PAGE_SIZE, offset, q: search || undefined },
        signal,
      ),
  })
}

export function useReport(id: string) {
  return useQuery({
    queryKey: [...reportsKey, id],
    queryFn: ({ signal }) => getData<Report>(`/reports/${id}`, undefined, signal),
  })
}

export function useRate(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: { rating: number; comment: string | null }) =>
      (await api.post<Feedback>(`/reports/${id}/feedback`, { body: input })).data,
    onSuccess: () => void client.invalidateQueries({ queryKey: reportsKey }),
  })
}

export function useResend(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => api.post(`/reports/${id}/resend`),
    onSuccess: () => void client.invalidateQueries({ queryKey: reportsKey }),
  })
}

/** A value that follows `value` after it has stopped changing for `ms`. For search boxes. */
export function useDebounced<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return debounced
}
