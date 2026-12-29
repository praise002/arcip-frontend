import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/fields'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { applyServerError, RATE_LIMIT_SECONDS } from '@/features/auth/formErrors'
import { useCooldown } from '@/features/auth/useCooldown'
import { rememberAdminEmail } from '@/features/admin/session'
import { api, ApiError } from '@/lib/api/client'
import { useAdminSession } from '@/lib/auth/context'

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})
type Values = z.infer<typeof schema>

export function AdminLoginPage() {
  const { signIn } = useAdminSession()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })
  const [formError, setFormError] = useState<string | null>(null)
  const lock = useCooldown()

  async function onSubmit(values: Values) {
    setFormError(null)
    const email = values.email.toLowerCase()
    try {
      const result = await api.post<{ access: string; refresh: string }>('/admin/auth/login', {
        body: { email, password: values.password },
      })
      rememberAdminEmail(email)
      signIn(result.data)
    } catch (error) {
      const outcome = applyServerError(error, form, ['email', 'password'])
      if (outcome) {
        setFormError(outcome.message)
        if (outcome.rateLimited) lock.start(RATE_LIMIT_SECONDS)
        if (error instanceof ApiError && error.errCode === 'invalid_email_or_password') {
          form.resetField('password')
          form.setFocus('password')
        }
      }
    }
  }

  return (
    <AuthLayout title="Admin sign in" intro="For ARCIP staff only.">
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
        {formError ? (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
            {formError}
          </p>
        ) : null}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          error={form.formState.errors.email?.message}
          {...form.register('email')}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <Button type="submit" disabled={form.formState.isSubmitting || lock.remaining > 0}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  )
}
