import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { TextareaField, TextField } from '@/components/fields'
import { applyServerError } from '@/features/auth/formErrors'
import { useSaveProduct } from '@/features/products/hooks'
import type { Product } from '@/lib/api/types'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(100, 'Use 100 characters or fewer'),
  website: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || /^https?:\/\/\S+$/i.test(value),
      'Enter a web address starting with https://',
    ),
  description: z.string().trim().max(1000, 'Use 1000 characters or fewer'),
})
type Values = z.infer<typeof schema>

/** Add a product, or edit one when `product` is given. */
export function ProductForm({ product, onDone }: { product?: Product; onDone: () => void }) {
  const save = useSaveProduct(product?.id)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: product?.name ?? '',
      website: product?.website ?? '',
      description: product?.description ?? '',
    },
  })
  const { register, handleSubmit, formState } = form
  const [formError, setFormError] = useState<string | null>(null)

  async function onSubmit(values: Values) {
    setFormError(null)
    try {
      await save.mutateAsync({
        name: values.name,
        website: values.website || null,
        description: values.description || null,
      })
      onDone()
    } catch (error) {
      const outcome = applyServerError(error, form, ['name', 'website', 'description'])
      if (outcome) setFormError(outcome.message)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-3">
      {formError ? (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          {formError}
        </p>
      ) : null}
      <TextField
        label="Product name"
        error={formState.errors.name?.message}
        {...register('name')}
      />
      <TextField
        label="Website (optional)"
        type="url"
        autoComplete="url"
        error={formState.errors.website?.message}
        {...register('website')}
      />
      <TextareaField
        label="Description (optional)"
        error={formState.errors.description?.message}
        {...register('description')}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={formState.isSubmitting}>
          {product ? 'Save product' : 'Add product'}
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
