import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { getData, getPage, PAGE_SIZE } from '@/lib/api/queries'
import type { components } from '@/lib/api/schema'

type S = components['schemas']
export type AdminUser = S['AdminUserSummary']
export type AdminUserDetail = S['AdminUserDetail']
export type AdminAuditEntry = S['AdminAuditEntryRead']
export type UserAuditEntry = S['AuditEntryRead']
export type MonthlyCost = S['MonthlyCostRead']
export type UserCost = S['UserCostRead']
export type ReviewSummary = S['ReviewReportSummary']
export type ReviewReport = S['ReviewReportRead']
export type LogJob = S['JobRead']

type Params = Record<string, string | number | undefined>

const clean = (params: Params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined),
  )

/** A paged admin list, kept under the `admin` key so any admin action can refresh it. */
export function useAdminList<T>(path: string, params: Params = {}, offset = 0) {
  return useQuery({
    queryKey: ['admin', path, params, offset],
    queryFn: ({ signal }) =>
      getPage<T>(path, { limit: PAGE_SIZE, offset, ...clean(params) }, signal),
  })
}

export function useAdminItem<T>(path: string) {
  return useQuery({
    queryKey: ['admin', path],
    queryFn: ({ signal }) => getData<T>(path, undefined, signal),
  })
}

type ActionInput = { action: string; method?: 'post' | 'put' | 'delete'; body?: unknown }

/** An action on one user: disable, enable, delete, change plan, and so on. */
export function useUserAction(userId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ action, method = 'post', body }: ActionInput) => {
      const path = action ? `/admin/users/${userId}/${action}` : `/admin/users/${userId}`
      return (await api[method](path, body === undefined ? {} : { body })).data
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: ['admin'] }),
  })
}
