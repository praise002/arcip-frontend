import { useQuery } from '@tanstack/react-query'
import { getData } from '@/lib/api/queries'
import type { Profile, Usage } from '@/lib/api/types'

export const profileKey = ['profile'] as const
export const usageKey = ['usage'] as const

/** The signed-in person. Loaded once into the query cache and shown in the header. */
export function useProfile() {
  return useQuery({
    queryKey: profileKey,
    queryFn: ({ signal }) => getData<Profile>('/profile', undefined, signal),
    staleTime: 5 * 60_000,
  })
}

/** Plan limits and what has been used. */
export function useUsage() {
  return useQuery({
    queryKey: usageKey,
    queryFn: ({ signal }) => getData<Usage>('/profile/usage', undefined, signal),
  })
}
