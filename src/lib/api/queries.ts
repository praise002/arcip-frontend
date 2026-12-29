import { api, type RequestOptions } from '@/lib/api/client'
import type { Page } from '@/lib/api/types'

type Query = NonNullable<RequestOptions['query']>

/** GET and return just the data. For `useQuery` functions. */
export async function getData<T>(path: string, query?: Query, signal?: AbortSignal): Promise<T> {
  const result = await api.get<T>(path, { query, signal })
  return result.data
}

/** GET a paginated list: the items and the page meta. */
export async function getPage<T>(
  path: string,
  query?: Query,
  signal?: AbortSignal,
): Promise<Page<T>> {
  const result = await api.get<T[]>(path, { query, signal })
  const items = result.data ?? []
  return {
    items,
    meta: result.meta ?? { total: items.length, limit: items.length, offset: 0 },
  }
}

export const PAGE_SIZE = 20
