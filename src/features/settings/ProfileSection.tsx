import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField } from '@/components/fields'
import { applyServerError } from '@/features/auth/formErrors'
import { useSaveProfile } from '@/features/settings/hooks'
import type { Profile } from '@/lib/api/types'

const schema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, 'Enter your first name')
    .max(50, 'Use 50 characters or fewer'),
  last_name: z.string().trim().max(50, 'Use 50 characters or fewer'),
  company: z.string().trim().max(50, 'Use 50 characters or fewer'),
})
type Values = z.infer<typeof schema>

export function ProfileSection({ profile }: { profile: Profile }) {
  const save = useSaveProfile()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: profile.first_name,
      last_name: profile.last_name,
      company: profile.company ?? '',
    },
  })
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  async function onSubmit(values: Values) {
    setMessage(null)
    try {
      await save.mutateAsync({ ...values, company: values.company || null })
      setMessage({ ok: true, text: 'Profile saved.' })
    } catch (error) {
      const outcome = applyServerError(error, form, ['first_name', 'last_name', 'company'])
      if (outcome) setMessage({ ok: false, text: outcome.message })
    }
  }

  return (
    <Card aria-label="Profile" className="grid gap-3">
      <h2 className="text-lg font-medium">Profile</h2>
      <p className="text-sm text-neutral-600">Signed in as {profile.email}</p>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3">
        {message ? (
          <p
            role={message.ok ? 'status' : 'alert'}
            className={message.ok ? 'text-sm text-green-800' : 'text-sm text-red-800'}
          >
            {message.text}
          </p>
        ) : null}
        <TextField
          label="First name"
          autoComplete="given-name"
          error={form.formState.errors.first_name?.message}
          {...form.register('first_name')}
        />
        <TextField
          label="Last name"
          autoComplete="family-name"
          error={form.formState.errors.last_name?.message}
          {...form.register('last_name')}
        />
        <TextField
          label="Company (optional)"
          autoComplete="organization"
          error={form.formState.errors.company?.message}
          {...form.register('company')}
        />
        <div>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            Save profile
          </Button>
        </div>
      </form>
    </Card>
  )
}
