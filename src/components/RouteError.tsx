import { ErrorPage } from '@/components/ErrorPage'

/** For a failure the page boundary cannot catch (the layout itself); a reload is the retry. */
export function RouteError() {
  return <ErrorPage onRetry={() => window.location.reload()} />
}
