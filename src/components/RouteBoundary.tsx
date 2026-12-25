import { Outlet, useLocation } from 'react-router'
import { ErrorBoundary } from '@/components/ErrorBoundary'

/** Wraps every page, so a crash replaces the page and not the whole app. */
export function RouteBoundary() {
  const location = useLocation()
  return (
    <ErrorBoundary resetKey={location.key}>
      <Outlet />
    </ErrorBoundary>
  )
}
