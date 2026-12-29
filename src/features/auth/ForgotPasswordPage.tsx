import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { api, ApiError } from '@/lib/api/client'
import { errorMessage, messageForCode } from '@/lib/api/errors'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { applyServerError, RATE_LIMIT_SECONDS } from '@/features/auth/formErrors'
import { passwordRules } from '@/features/auth/password'
import { PasswordRules } from '@/features/auth/PasswordRules'
import { TextField } from '@/features/auth/TextField'
import { useCooldown } from '@/features/auth/useCooldown'
import { useSession } from '@/lib/auth/context'

const RESEND_SECONDS = 120

const emailSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
})
const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') })
const passwordSchema = z
  .object({
    password: z.string().refine((value) => passwordRules(value).every((rule) => rule.met), {
      message: 'Use at least 8 characters, with upper and lower case letters, a digit and a symbol',
    }),
    confirm: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'The passwords do not match',
  })

type Step = 'email' | 'code' | 'password'

/** Forgot password: email, then the emailed code, then a new password. One page, three steps. */
export function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  // The reset token is held in memory only, for ten minutes at most.
  const [resetToken, setResetToken] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const resend = useCooldown()

  return (
    <AuthLayout
      title="Reset your password"
      intro={
        <Link to="/login" className="underline">
          Back to sign in
        </Link>
      }
    >
      {notice ? (
        <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-900">
          {notice}
        </p>
      ) : null}
      {step === 'email' ? (
        <EmailStep
          onDone={(address) => {
            setEmail(address)
            setNotice(`If an account exists for ${address}, we sent it a 6-digit code.`)
            resend.start(RESEND_SECONDS)
            setStep('code')
          }}
        />
      ) : null}
      {step === 'code' ? (
        <CodeStep
          email={email}
          remaining={resend.remaining}
          onResent={(message) => {
            setNotice(message)
            resend.start(RESEND_SECONDS)
          }}
          onRateLimited={() => resend.start(RATE_LIMIT_SECONDS)}
          onDone={(token) => {
            setNotice(null)
            setResetToken(token)
            setStep('password')
          }}
        />
      ) : null}
      {step === 'password' ? (
        <PasswordStep
          resetToken={resetToken}
          onExpired={() => {
            setResetToken('')
            setNotice('This reset has expired. Please start again.')
            setStep('email')
          }}
        />
      ) : null}
    </AuthLayout>
  )
}

function useFormMessage() {
  const [message, setMessage] = useState<string | null>(null)
  const lock = useCooldown()
  return { message, setMessage, lock }
}

function Alert({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
      {message}
    </p>
  ) : null
}

function EmailStep({ onDone }: { onDone: (email: string) => void }) {
  const form = useForm({ resolver: zodResolver(emailSchema), defaultValues: { email: '' } })
  const { message, setMessage, lock } = useFormMessage()

  async function onSubmit(values: z.infer<typeof emailSchema>) {
    setMessage(null)
    const email = values.email.toLowerCase()
    try {
      await api.post('/auth/forgot-password', { body: { email } })
      // Same answer whether or not the account exists.
      onDone(email)
    } catch (error) {
      const outcome = applyServerError(error, form, ['email'])
      if (outcome) {
        setMessage(outcome.message)
        if (outcome.rateLimited) lock.start(RATE_LIMIT_SECONDS)
      }
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <Alert message={message} />
      <p className="text-sm text-neutral-600">
        Enter your email and we will send you a code to reset your password.
      </p>
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={form.formState.errors.email?.message}
        {...form.register('email')}
      />
      <Button type="submit" disabled={form.formState.isSubmitting || lock.remaining > 0}>
        Send code
      </Button>
    </form>
  )
}

function CodeStep(props: {
  email: string
  remaining: number
  onResent: (message: string) => void
  onRateLimited: () => void
  onDone: (token: string) => void
}) {
  const form = useForm({ resolver: zodResolver(codeSchema), defaultValues: { code: '' } })
  const { message, setMessage, lock } = useFormMessage()
  const [resending, setResending] = useState(false)

  async function onSubmit(values: z.infer<typeof codeSchema>) {
    setMessage(null)
    try {
      const result = await api.post<{ reset_token: string }>('/auth/verify-reset-otp', {
        body: { email: props.email, otp: Number(values.code) },
      })
      props.onDone(result.data.reset_token)
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.fieldErrors.otp) {
        form.setError('code', { type: 'server', message: messageForCode('invalid_otp') })
        form.setFocus('code')
        return
      }
      const outcome = applyServerError(error, form, [])
      if (outcome) {
        setMessage(outcome.message)
        if (outcome.rateLimited) lock.start(RATE_LIMIT_SECONDS)
        else form.setFocus('code')
      }
    }
  }

  async function onResend() {
    setMessage(null)
    setResending(true)
    try {
      await api.post('/auth/forgot-password', { body: { email: props.email } })
      props.onResent(`If an account exists for ${props.email}, we sent it a new code.`)
    } catch (error) {
      setMessage(errorMessage(error))
      if (error instanceof ApiError && error.status === 429) props.onRateLimited()
    } finally {
      setResending(false)
    }
  }

  const waiting = props.remaining > 0
  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <Alert message={message} />
      <TextField
        label="Verification code"
        autoComplete="one-time-code"
        inputMode="numeric"
        error={form.formState.errors.code?.message}
        {...form.register('code', {
          onChange: (event: { target: { value: string } }) =>
            form.setValue('code', event.target.value.replace(/\D/g, '').slice(0, 6)),
        })}
      />
      <Button type="submit" disabled={form.formState.isSubmitting || lock.remaining > 0}>
        Check code
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={waiting || resending}
        onClick={() => void onResend()}
      >
        {waiting
          ? `Resend code in ${Math.floor(props.remaining / 60)}:${String(props.remaining % 60).padStart(2, '0')}`
          : 'Resend code'}
      </Button>
    </form>
  )
}

function PasswordStep({ resetToken, onExpired }: { resetToken: string; onExpired: () => void }) {
  const navigate = useNavigate()
  const { signOut } = useSession()
  const form = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', confirm: '' },
  })
  const password = useWatch({ control: form.control, name: 'password' })
  const { message, setMessage, lock } = useFormMessage()

  async function onSubmit(values: z.infer<typeof passwordSchema>) {
    setMessage(null)
    try {
      await api.post('/auth/reset-password', {
        body: {
          reset_token: resetToken,
          new_password: values.password,
          confirm_new_password: values.confirm,
        },
      })
    } catch (error) {
      if (error instanceof ApiError && error.errCode === 'invalid_token') return onExpired()
      const outcome = applyServerError(error, form, ['password'])
      if (outcome) {
        setMessage(outcome.message)
        if (outcome.rateLimited) lock.start(RATE_LIMIT_SECONDS)
      }
      return
    }
    // The backend ended every session of this account, so any token kept here is dead.
    signOut()
    void navigate('/login', {
      replace: true,
      state: { notice: 'Your password was changed. Sign in with the new one.' },
    })
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <Alert message={message} />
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
      <Button type="submit" disabled={form.formState.isSubmitting || lock.remaining > 0}>
        Change password
      </Button>
    </form>
  )
}
