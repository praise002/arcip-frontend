import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/api/errors'

/** A failed load, with our wording for the cause and a way to try again. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="grid justify-items-start gap-3 rounded-lg bg-red-50 p-4 text-red-900"
    >
      <p>{errorMessage(error)}</p>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}
