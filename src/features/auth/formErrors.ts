import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { ApiError } from '@/lib/api/client'
import { errorMessage } from '@/lib/api/errors'

export const RATE_LIMIT_SECONDS = 30

export type Outcome = { message: string; rateLimited: boolean }

/**
 * Puts the server's field messages under their fields and focuses the first one. Returns what is
 * left to show above the form: a message for anything that is not about a single field.
 */
export function applyServerError<T extends FieldValues>(
  error: unknown,
  form: UseFormReturn<T>,
  fields: readonly Path<T>[],
): Outcome | null {
  if (error instanceof ApiError && error.status === 422) {
    const placed = fields.filter((field) => error.fieldErrors[field])
    for (const field of placed) {
      form.setError(field, { type: 'server', message: error.fieldErrors[field] ?? '' })
    }
    const first = placed[0]
    if (first) {
      form.setFocus(first)
      return null
    }
  }
  return {
    message: errorMessage(error),
    rateLimited: error instanceof ApiError && error.status === 429,
  }
}
