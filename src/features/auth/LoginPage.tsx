import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { login, resendCode } from '@/features/auth/api'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { GoogleLink } from '@/features/auth/GoogleLink'
import { applyServerError, RATE_LIMIT_SECONDS } from '@/features/auth/formErrors'
import { verifyEmailState } from '@/features/auth/navigation'
import { setPending } from '@/features/auth/pending'
import { TextField } from '@/features/auth/TextField'
import { useCooldown } from '@/features/auth/useCooldown'
import { ApiError } from '@/lib/api/client'
import { useSession } from '@/lib/auth/context'

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})

type Values = z.infer<typeof schema>
const FIELDS = ['email', 'password'] as const

export function LoginPage() {
  const navigate = useNavigate()
  const { signIn } = useSession()
  const next = useSearchParams()[0].get('next')
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })
  const { register, handleSubmit, getValues, resetField, setFocus, formState } = form
  const { errors, isSubmitting } = formState
  const [formError, setFormError] = useState<string | null>(null)
  const [unverified, setUnverified] = useState(false)
  const [sending, setSending] = useState(false)
  const lock = useCooldown()

  function fail(error: unknown) {
    setUnverified(error instanceof ApiError && error.errCode === 'account_not_verified')
    const outcome = applyServerError(error, form, FIELDS)
    if (!outcome) return
    setFormError(outcome.message)
    if (outcome.rateLimited) lock.start(RATE_LIMIT_SECONDS)
    // One message for a wrong email or a wrong password. Keep the email, retype the password.
    if (error instanceof ApiError && error.errCode === 'invalid_email_or_password') {
      resetField('password')
      setFocus('password')
    }
  }

  async function onSubmit(values: Values) {
    setFormError(null)
    setUnverified(false)
    try {
      const tokens = await login({ email: values.email.toLowerCase(), password: values.password })
      signIn(tokens)
    } catch (error) {
      fail(error)
    }
  }

  /** The account exists but was never verified: send a code and carry on at the verify page. */
  async function onVerify() {
    const email = getValues('email').trim().toLowerCase()
    const password = getValues('password')
    setFormError(null)
    setSending(true)
    try {
      await resendCode(email)
    } catch (error) {
      const outcome = applyServerError(error, form, [])
      if (outcome) {
        setFormError(outcome.message)
        if (outcome.rateLimited) lock.start(RATE_LIMIT_SECONDS)
      }
      return
    } finally {
      setSending(false)
    }
    setPending({ email, password })
    void navigate('/verify-email', { state: verifyEmailState(email) })
  }

  return (
    <AuthLayout
      title="Sign in"
      intro={
        <>
          New here?{' '}
          <Link to="/register" className="underline">
            Create an account
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        {notice ? (
          <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-900">
            {notice}
          </p>
        ) : null}
        {formError ? (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
            {formError}
          </p>
        ) : null}
        {unverified ? (
          <div>
            <Button
              type="button"
              variant="outline"
              disabled={sending || lock.remaining > 0}
              onClick={() => void onVerify()}
            >
              Verify your email
            </Button>
          </div>
        ) : null}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" disabled={isSubmitting || lock.remaining > 0}>
          Sign in
        </Button>
        <p className="text-center text-sm">
          <Link to="/forgot-password" className="underline">
            Forgot password?
          </Link>
        </p>
      </form>
      <GoogleLink next={next} />
    </AuthLayout>
  )
}
