import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { ErrorPage } from '@/components/ErrorPage'
import { reportError } from '@/lib/monitoring'

/** For a failure the page boundary cannot catch (the layout itself); a reload is the retry. */
export function RouteError() {
  const error = useRouteError()
  useEffect(() => reportError(error), [error])
  return <ErrorPage onRetry={() => window.location.reload()} />
}
