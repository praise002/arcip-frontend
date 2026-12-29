import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { exchangeLoginCode } from '@/features/auth/api'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { takeReturnPath } from '@/features/auth/returnPath'
import { buttonVariants } from '@/components/ui/button'
import { errorMessage, GENERIC_ERROR, messageForCode } from '@/lib/api/errors'
import { useSession } from '@/lib/auth/context'

const INVALID_LINK = "This sign-in link isn't valid. Please try again."

/**
 * Where the backend sends the browser after Google: `?code=` to trade for tokens, or `?error=`
 * with one of our error codes. Only our own wording is shown, never text from the address bar.
 */
export function CallbackPage() {
  const navigate = useNavigate()
  const { signIn } = useSession()
  const [search] = useSearchParams()
  // Read once: the address is cleaned up below, which would otherwise lose the code mid-exchange.
  const [initial] = useState(() => ({ code: search.get('code'), error: search.get('error') }))
  const [failure, setFailure] = useState<string | null>(() => {
    if (initial.error) return messageForCode(initial.error) ?? GENERIC_ERROR
    return initial.code ? null : INVALID_LINK
  })
  // Effects run twice in development (StrictMode), and a code works once, so a second exchange
  // would fail. Only a real browser run shows this: e2e/google.spec.ts counts the requests.
  const started = useRef(false)

  useEffect(() => {
    // Take the one-time code out of the address bar and the browser history.
    void navigate('/auth/callback', { replace: true })
    if (!initial.code || initial.error || started.current) return
    started.current = true
    exchangeLoginCode(initial.code).then(
      (tokens) => {
        signIn({ access: tokens.access, refresh: tokens.refresh })
        void navigate(takeReturnPath(), { replace: true })
      },
      (error: unknown) => setFailure(errorMessage(error)),
    )
  }, [initial, navigate, signIn])

  if (failure) {
    return (
      <AuthLayout title="Sign-in problem">
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          {failure}
        </p>
        <Link to="/login" className={buttonVariants({ variant: 'outline' })}>
          Back to sign in
        </Link>
      </AuthLayout>
    )
  }
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <p role="status" className="text-neutral-600">
        Signing you in…
      </p>
    </main>
  )
}
