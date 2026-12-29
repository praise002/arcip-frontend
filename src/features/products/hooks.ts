import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { getPage, PAGE_SIZE } from '@/lib/api/queries'
import type { Product } from '@/lib/api/types'
import { usageKey } from '@/features/profile/useProfile'

export const productsKey = ['products'] as const

export function useProducts(offset = 0) {
  return useQuery({
    queryKey: [...productsKey, { offset }],
    queryFn: ({ signal }) => getPage<Product>('/products', { limit: PAGE_SIZE, offset }, signal),
  })
}

/** Every product, for a select list. */
export function useAllProducts() {
  return useQuery({
    queryKey: [...productsKey, 'all'],
    queryFn: ({ signal }) => getPage<Product>('/products', { limit: 100, offset: 0 }, signal),
  })
}

export type ProductInput = { name: string; website?: string | null; description?: string | null }

export function useSaveProduct(id?: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: ProductInput) => {
      const result = id
        ? await api.patch<Product>(`/products/${id}`, { body: input })
        : await api.post<Product>('/products', { body: input })
      return result.data
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: productsKey })
      void client.invalidateQueries({ queryKey: usageKey })
    },
  })
}

export function useDeleteProduct() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: productsKey })
      void client.invalidateQueries({ queryKey: usageKey })
    },
  })
}
