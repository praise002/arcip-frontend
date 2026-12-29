import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { SelectField, TextField } from '@/components/fields'
import { applyServerError } from '@/features/auth/formErrors'
import { useCreateCompetitor } from '@/features/competitors/hooks'
import type { Product } from '@/lib/api/types'

const schema = z.object({
  product_id: z.string().min(1, 'Choose a product'),
  name: z.string().trim().min(1, 'Enter a name').max(100, 'Use 100 characters or fewer'),
  main_url: z
    .string()
    .trim()
    .min(1, 'Enter their website')
    .regex(/^https?:\/\/\S+$/i, 'Enter a web address starting with https://'),
})
type Values = z.infer<typeof schema>

/** Add a competitor to one of the person's products. */
export function CompetitorForm({
  products,
  onDone,
}: {
  products: Product[]
  onDone: (id: string) => void
}) {
  const create = useCreateCompetitor()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      product_id: products.length === 1 ? (products[0]?.id ?? '') : '',
      name: '',
      main_url: '',
    },
  })
  const { register, handleSubmit, formState } = form
  const [formError, setFormError] = useState<string | null>(null)

  async function onSubmit(values: Values) {
    setFormError(null)
    try {
      const competitor = await create.mutateAsync(values)
      onDone(competitor.id)
    } catch (error) {
      const outcome = applyServerError(error, form, ['product_id', 'name', 'main_url'])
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
      <SelectField
        label="Product"
        error={formState.errors.product_id?.message}
        {...register('product_id')}
      >
        <option value="">Choose a product</option>
        {products.map((product) => (
          <option key={product.id} value={product.id}>
            {product.name}
          </option>
        ))}
      </SelectField>
      <TextField
        label="Competitor name"
        error={formState.errors.name?.message}
        {...register('name')}
      />
      <TextField
        label="Their website"
        type="url"
        autoComplete="url"
        hint="We will find their pricing, features, news and social pages from here."
        error={formState.errors.main_url?.message}
        {...register('main_url')}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={formState.isSubmitting}>
          Add competitor
        </Button>
        <Button type="button" variant="outline" onClick={() => onDone('')}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
