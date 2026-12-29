import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { resendCode, verifyEmail } from '@/features/auth/api'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { applyServerError, RATE_LIMIT_SECONDS } from '@/features/auth/formErrors'
import { clearPending, getPending } from '@/features/auth/pending'
import { TextField } from '@/features/auth/TextField'
import { useCooldown } from '@/features/auth/useCooldown'
import { ApiError } from '@/lib/api/client'
import { messageForCode } from '@/lib/api/errors'
import { useSession } from '@/lib/auth/context'

const RESEND_SECONDS = 120

type RouteState = { email?: string; sentAt?: number } | null

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/**
 * Registration leaves the email in route state and the password in memory. After a reload the
 * email survives (the browser keeps route state) and the password does not, so the page asks.
 */
export function VerifyEmailPage() {
  const state = useLocation().state as RouteState
  const email = state?.email ?? null
  const pending = getPending()
  const password = pending && pending.email === email ? pending.password : null
  // A change in what is known is a different form: the schema and the fields differ.
  return (
    <VerifyForm
      key={`${email ?? ''}|${password ? 'p' : ''}`}
      email={email}
      password={password}
      sentAt={state?.sentAt}
    />
  )
}

type FormProps = { email: string | null; password: string | null; sentAt: number | undefined }

function VerifyForm({ email, password, sentAt }: FormProps) {
  const { signIn } = useSession()

  const schema = useMemo(
    () =>
      z.object({
        email: email
          ? z.string()
          : z
              .string()
              .trim()
              .min(1, 'Enter your email address')
              .email('Enter a valid email address'),
        password: password ? z.string() : z.string().min(1, 'Enter your password'),
        code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
      }),
    [email, password],
  )
  type Values = z.infer<typeof schema>

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: email ?? '', password: password ?? '', code: '' },
  })
  const { register, handleSubmit, setValue, getValues, setError, setFocus, formState } = form
  const { errors, isSubmitting } = formState

  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [resending, setResending] = useState(false)
  const submitLock = useCooldown()
  const resendCooldown = useCooldown(
    sentAt ? { since: sentAt, seconds: RESEND_SECONDS } : undefined,
  )

  function report(error: unknown, focus: 'code' | 'email') {
    // The server only accepts codes from 100000 to 999999, so a code like 012345 is refused as a
    // number (a 422 keyed `otp`) before it is ever compared. To the person it is a wrong code.
    if (error instanceof ApiError && error.status === 422 && error.fieldErrors.otp) {
      setError('code', { type: 'server', message: messageForCode('invalid_otp') })
      setFocus('code')
      return
    }
    const outcome = applyServerError(error, form, ['email', 'password', 'code'])
    if (!outcome) return
    setFormError(outcome.message)
    if (outcome.rateLimited) submitLock.start(RATE_LIMIT_SECONDS)
    else setFocus(focus)
  }

  async function onSubmit(values: Values) {
    setFormError(null)
    setNotice(null)
    const address = (email ?? values.email).trim().toLowerCase()
    try {
      const tokens = await verifyEmail({
        email: address,
        otp: Number(values.code),
        password: password ?? values.password,
      })
      clearPending()
      signIn({ access: tokens.access, refresh: tokens.refresh })
    } catch (error) {
      report(error, 'code')
    }
  }

  async function onResend() {
    setFormError(null)
    setNotice(null)
    const address = (email ?? getValues('email')).trim().toLowerCase()
    if (!address) {
      setError('email', { message: 'Enter your email address' })
      setFocus('email')
      return
    }
    setResending(true)
    try {
      await resendCode(address)
      resendCooldown.start(RESEND_SECONDS)
      setNotice('A new code is on its way. Check your email.')
    } catch (error) {
      const outcome = applyServerError(error, form, [])
      if (outcome) {
        setFormError(outcome.message)
        if (outcome.rateLimited) resendCooldown.start(RATE_LIMIT_SECONDS)
      }
    } finally {
      setResending(false)
    }
  }

  const waiting = resendCooldown.remaining > 0

  return (
    <AuthLayout
      title="Check your email"
      intro={
        email ? (
          <>
            <p>We sent a 6-digit code to</p>
            <p className="font-medium text-neutral-900">{email}</p>
          </>
        ) : (
          <p>Enter the email you registered with and the 6-digit code we sent you.</p>
        )
      }
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        {formError ? (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
            {formError}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-900">
            {notice}
          </p>
        ) : null}
        {email ? null : (
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />
        )}
        {password ? null : (
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            hint="Enter the password you chose when you registered."
            {...register('password')}
          />
        )}
        <TextField
          label="Verification code"
          autoComplete="one-time-code"
          inputMode="numeric"
          error={errors.code?.message}
          {...register('code', {
            // Paste-friendly: "123 456" and "123-456" both become 123456.
            onChange: (event: { target: { value: string } }) =>
              setValue('code', event.target.value.replace(/\D/g, '').slice(0, 6)),
          })}
        />
        <Button type="submit" disabled={isSubmitting || submitLock.remaining > 0}>
          Verify email
        </Button>
        <div className="grid gap-1 text-sm text-neutral-600">
          <Button
            type="button"
            variant="outline"
            disabled={waiting || resending}
            onClick={() => void onResend()}
          >
            {waiting ? `Resend code in ${clock(resendCooldown.remaining)}` : 'Resend code'}
          </Button>
          <p>You can request up to 3 codes an hour.</p>
        </div>
      </form>
    </AuthLayout>
  )
}
