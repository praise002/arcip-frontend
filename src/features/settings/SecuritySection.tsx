import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TextField } from '@/components/fields'
import { applyServerError } from '@/features/auth/formErrors'
import { passwordRules } from '@/features/auth/password'
import { PasswordRules } from '@/features/auth/PasswordRules'
import { api } from '@/lib/api/client'
import { useSession } from '@/lib/auth/context'

const schema = z
  .object({
    current: z.string().min(1, 'Enter your current password'),
    password: z.string().refine((value) => passwordRules(value).every((rule) => rule.met), {
      message: 'Use at least 8 characters, with upper and lower case letters, a digit and a symbol',
    }),
    confirm: z.string().min(1, 'Confirm your new password'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'The passwords do not match',
  })
type Values = z.infer<typeof schema>

export function SecuritySection() {
  const { signIn, logoutAll } = useSession()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { current: '', password: '', confirm: '' },
  })
  const password = useWatch({ control: form.control, name: 'password' })
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  async function onSubmit(values: Values) {
    setMessage(null)
    try {
      const result = await api.post<{ access: string; refresh: string }>('/auth/change-password', {
        body: {
          current_password: values.current,
          new_password: values.password,
          confirm_new_password: values.confirm,
        },
      })
      // Every other session ended; this one carries on with the new pair.
      signIn(result.data)
      form.reset()
      setMessage({ ok: true, text: 'Password changed. Your other devices were signed out.' })
    } catch (error) {
      const outcome = applyServerError(error, form, [])
      if (outcome) setMessage({ ok: false, text: outcome.message })
      if (!outcome) setMessage({ ok: false, text: 'Check the highlighted fields.' })
    }
  }

  return (
    <Card aria-label="Security" className="grid gap-3">
      <h2 className="text-lg font-medium">Security</h2>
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
          label="Current password"
          type="password"
          autoComplete="current-password"
          error={form.formState.errors.current?.message}
          {...form.register('current')}
        />
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          error={form.formState.errors.password?.message}
          hint={<PasswordRules value={password} />}
          {...form.register('password')}
        />
        <TextField
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={form.formState.errors.confirm?.message}
          {...form.register('confirm')}
        />
        <div>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            Change password
          </Button>
        </div>
      </form>
      <div className="border-t pt-3">
        <Button variant="outline" onClick={() => void logoutAll()}>
          Sign out of all devices
        </Button>
      </div>
    </Card>
  )
}
