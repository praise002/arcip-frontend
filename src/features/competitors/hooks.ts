import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { getData, getPage, PAGE_SIZE } from '@/lib/api/queries'
import type { Competitor, CompetitorSummary } from '@/lib/api/types'
import { usageKey } from '@/features/profile/useProfile'

export const competitorsKey = ['competitors'] as const

const WORKING = new Set(['pending', 'discovering'])
export const isDiscovering = (status: string) => WORKING.has(status)
const POLL_MS = 3000

export function useCompetitors(offset = 0) {
  return useQuery({
    queryKey: [...competitorsKey, { offset }],
    queryFn: ({ signal }) =>
      getPage<CompetitorSummary>('/competitors', { limit: PAGE_SIZE, offset }, signal),
    // Keep checking while any competitor is still having its pages found.
    refetchInterval: (query) =>
      query.state.data?.items.some((item) => isDiscovering(item.discovery_status))
        ? POLL_MS
        : false,
  })
}

/** Every competitor, for a select list. */
export function useAllCompetitors() {
  return useQuery({
    queryKey: [...competitorsKey, 'all'],
    queryFn: ({ signal }) =>
      getPage<CompetitorSummary>('/competitors', { limit: 100, offset: 0 }, signal),
  })
}

export function useCompetitor(id: string) {
  return useQuery({
    queryKey: [...competitorsKey, id],
    queryFn: ({ signal }) => getData<Competitor>(`/competitors/${id}`, undefined, signal),
    refetchInterval: (query) =>
      query.state.data && isDiscovering(query.state.data.discovery_status) ? POLL_MS : false,
  })
}

export type CompetitorInput = { name: string; main_url: string; product_id: string }

function useRefresh() {
  const client = useQueryClient()
  return () => {
    void client.invalidateQueries({ queryKey: competitorsKey })
    void client.invalidateQueries({ queryKey: usageKey })
  }
}

export function useCreateCompetitor() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (input: CompetitorInput) =>
      (await api.post<Competitor>('/competitors', { body: input })).data,
    onSuccess: refresh,
  })
}

export function useUpdateCompetitor(id: string) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (input: { name: string; main_url: string }) =>
      (await api.patch<Competitor>(`/competitors/${id}`, { body: input })).data,
    onSuccess: refresh,
  })
}

export function useDeleteCompetitor() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/competitors/${id}`),
    onSuccess: refresh,
  })
}

export function useDiscover(id: string) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: () => api.post(`/competitors/${id}/discover`),
    onSuccess: refresh,
  })
}
