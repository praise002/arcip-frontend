import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { getData } from '@/lib/api/queries'
import type { Profile, Schedule, ScheduleUpdate } from '@/lib/api/types'
import { profileKey } from '@/features/profile/useProfile'

export const scheduleKey = ['schedule'] as const

export function useSchedule() {
  return useQuery({
    queryKey: scheduleKey,
    queryFn: ({ signal }) => getData<Schedule>('/schedule', undefined, signal),
  })
}

export function useSaveSchedule() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: ScheduleUpdate) =>
      (await api.patch<Schedule>('/schedule', { body: input })).data,
    onSuccess: (schedule) => client.setQueryData(scheduleKey, schedule),
  })
}

export function useRunAllNow() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async () => (await api.post<{ job_ids: string[] }>('/schedule/run-now')).data,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['jobs'] })
      void client.invalidateQueries({ queryKey: ['usage'] })
    },
  })
}

export function useSaveProfile() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: { first_name: string; last_name: string; company: string | null }) =>
      (await api.patch<Profile>('/profile', { body: input })).data,
    onSuccess: (profile) => client.setQueryData(profileKey, profile),
  })
}
