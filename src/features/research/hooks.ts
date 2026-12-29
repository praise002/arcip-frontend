import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { getData, getPage, PAGE_SIZE } from '@/lib/api/queries'
import type { Job, JobStatus } from '@/lib/api/types'
import { usageKey } from '@/features/profile/useProfile'

export const jobsKey = ['jobs'] as const
const ACTIVE = new Set(['pending', 'running'])
export const isActive = (status: string) => ACTIVE.has(status)
const POLL_MS = 2500

export function useTriggerResearch() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (competitorId: string) =>
      (
        await api.post<{ job_id: string; status: string }>('/research/trigger', {
          body: { competitor_id: competitorId },
        })
      ).data,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: jobsKey })
      void client.invalidateQueries({ queryKey: usageKey })
    },
  })
}

/** One job, checked every few seconds until it finishes. */
export function useJob(id: string | null) {
  const client = useQueryClient()
  return useQuery({
    queryKey: [...jobsKey, id],
    enabled: id !== null,
    queryFn: async ({ signal }) => {
      const job = await getData<JobStatus>(`/research/jobs/${id}`, undefined, signal)
      if (!isActive(job.status)) {
        // It finished: the report, the usage and the job list have all changed.
        void client.invalidateQueries({ queryKey: ['reports'] })
        void client.invalidateQueries({ queryKey: usageKey })
        void client.invalidateQueries({ queryKey: [...jobsKey, 'list'] })
      }
      return job
    },
    refetchInterval: (query) =>
      query.state.data && !isActive(query.state.data.status) ? false : POLL_MS,
  })
}

export function useJobs(offset = 0) {
  return useQuery({
    queryKey: [...jobsKey, 'list', { offset }],
    queryFn: ({ signal }) => getPage<Job>('/research/jobs', { limit: PAGE_SIZE, offset }, signal),
    refetchInterval: (query) =>
      query.state.data?.items.some((job) => isActive(job.status)) ? POLL_MS : false,
  })
}
