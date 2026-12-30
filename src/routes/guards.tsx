import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { LoadingScreen } from '@/components/LoadingScreen'
import { Unreachable } from '@/components/Unreachable'
import { useSession } from '@/lib/auth/context'
import { loginPath, safeNext } from '@/lib/auth/redirect'
import { HomePage } from '@/routes/HomePage'

/**
 * Pages that need a signed-in user. A signed-out visitor sees the public home page at `/`, and
 * from any other page goes to /login and comes back.
 */
export function RequireAuth() {
  const { status, explicit, notice, restore } = useSession()
  const location = useLocation()

  if (status === 'restoring') return <LoadingScreen />
  if (status === 'unreachable') return <Unreachable onRetry={() => void restore()} />
  if (status === 'signedOut') {
    if (!explicit && location.pathname === '/') return <HomePage />
    // A deliberate sign-out starts clean; an expired session remembers the page.
    return explicit ? (
      <Navigate to="/login" replace state={notice ? { notice } : undefined} />
    ) : (
      <Navigate to={loginPath(location)} replace />
    )
  }
  return <Outlet />
}

/** Sign-in, registration and the like. A signed-in user is sent on to where they were going. */
export function PublicOnly() {
  const { status } = useSession()
  const [params] = useSearchParams()

  if (status === 'restoring') return <LoadingScreen />
  if (status === 'signedIn') return <Navigate to={safeNext(params.get('next'))} replace />
  return <Outlet />
}
