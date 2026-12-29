import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { register as registerAccount } from '@/features/auth/api'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { applyServerError, RATE_LIMIT_SECONDS } from '@/features/auth/formErrors'
import { setPending } from '@/features/auth/pending'
import { PASSWORD_MAX, PASSWORD_MIN, passwordRules } from '@/features/auth/password'
import { PasswordRules } from '@/features/auth/PasswordRules'
import { TextField } from '@/features/auth/TextField'
import { useCooldown } from '@/features/auth/useCooldown'
import { ApiError } from '@/lib/api/client'

const NAME_MAX = 50

const schema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, 'Enter your email address')
      .email('Enter a valid email address'),
    first_name: z
      .string()
      .trim()
      .min(1, 'Enter your first name')
      .max(NAME_MAX, `Use ${NAME_MAX} characters or fewer`),
    last_name: z.string().trim().max(NAME_MAX, `Use ${NAME_MAX} characters or fewer`),
    password: z.string().superRefine((value, context) => {
      const rules = passwordRules(value)
      if ([...value].length < PASSWORD_MIN) {
        context.addIssue({ code: 'custom', message: `Use at least ${PASSWORD_MIN} characters` })
      } else if ([...value].length > PASSWORD_MAX) {
        context.addIssue({ code: 'custom', message: `Use ${PASSWORD_MAX} characters or fewer` })
      } else if (rules.some((rule) => !rule.met)) {
        context.addIssue({
          code: 'custom',
          message: 'Add an upper case letter, a lower case letter, a digit and a symbol',
        })
      }
    }),
    confirm: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'The passwords do not match',
  })

type Values = z.infer<typeof schema>
/** What the verify page needs to know: where the code went, and when, for the resend countdown. */
function codeSentTo(email: string) {
  return { email, sentAt: Date.now() }
}

const FIELDS = ['email', 'first_name', 'last_name', 'password'] as const

export function RegisterPage() {
  const navigate = useNavigate()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', first_name: '', last_name: '', password: '', confirm: '' },
  })
  const { register, handleSubmit, control, formState } = form
  const password = useWatch({ control, name: 'password' })
  const { errors, isSubmitting } = formState
  const [formError, setFormError] = useState<string | null>(null)
  const [exists, setExists] = useState(false)
  const lock = useCooldown()

  async function onSubmit(values: Values) {
    setFormError(null)
    setExists(false)
    const email = values.email.toLowerCase()
    try {
      await registerAccount({
        email,
        first_name: values.first_name,
        last_name: values.last_name,
        password: values.password,
      })
    } catch (error) {
      if (error instanceof ApiError && error.errCode === 'user_already_exists') {
        setExists(true)
        setFormError('An account with this email already exists.')
        return
      }
      const outcome = applyServerError(error, form, FIELDS)
      if (outcome) {
        setFormError(outcome.message)
        if (outcome.rateLimited) lock.start(RATE_LIMIT_SECONDS)
      }
      return
    }
    setPending({ email, password: values.password })
    void navigate('/verify-email', { state: codeSentTo(email) })
  }

  return (
    <AuthLayout
      title="Create your account"
      intro={
        <>
          Already have an account?{' '}
          <Link to="/login" className="underline">
            Sign in
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        {formError ? (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
            <span>{formError}</span>
            {exists ? (
              <>
                {' '}
                <Link to="/login" className="underline">
                  Sign in
                </Link>
              </>
            ) : null}
          </p>
        ) : null}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="First name"
          autoComplete="given-name"
          error={errors.first_name?.message}
          {...register('first_name')}
        />
        <TextField
          label="Last name (optional)"
          autoComplete="family-name"
          error={errors.last_name?.message}
          {...register('last_name')}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          hint={<PasswordRules value={password} />}
          {...register('password')}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <Button type="submit" disabled={isSubmitting || lock.remaining > 0}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
