import { Button } from '@/components/ui/button'

/** Shown when a stored session could not be checked because the server did not answer. */
export function Unreachable({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="mx-auto grid min-h-screen max-w-md place-content-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">Can&apos;t reach ARCIP</h1>
      <p className="text-neutral-600">
        Check your connection. You are still signed in, and nothing was lost.
      </p>
      <div>
        <Button onClick={onRetry}>Try again</Button>
      </div>
    </main>
  )
}
