import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

/** Shown instead of a page that crashed. It never prints the error: that text is not for users. */
export function ErrorPage({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-neutral-600">An unexpected error stopped this page from loading.</p>
      <div className="flex items-center gap-4">
        <Button type="button" onClick={onRetry}>
          Try again
        </Button>
        <Link className="underline" to="/">
          Go to the home page
        </Link>
      </div>
    </main>
  )
}
