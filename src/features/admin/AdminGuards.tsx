import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingScreen } from '@/components/LoadingScreen'
import { Unreachable } from '@/components/Unreachable'
import { useAdminSession } from '@/lib/auth/context'

/** Admin pages need a signed-in admin. A signed-out visitor goes to the admin sign-in. */
export function RequireAdmin() {
  const { status, restore } = useAdminSession()
  const location = useLocation()
  if (status === 'restoring') return <LoadingScreen />
  if (status === 'unreachable') return <Unreachable onRetry={() => void restore()} />
  if (status === 'signedOut') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

export function AdminPublicOnly() {
  const { status } = useAdminSession()
  if (status === 'restoring') return <LoadingScreen />
  if (status === 'signedIn') return <Navigate to="/admin/users" replace />
  return <Outlet />
}
