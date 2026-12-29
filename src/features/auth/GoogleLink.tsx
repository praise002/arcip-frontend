import { buttonVariants } from '@/components/ui/button'
import { saveReturnPath } from '@/features/auth/returnPath'
import { backendUrl } from '@/lib/api/client'
import { cn } from '@/lib/utils'

/**
 * "Continue with Google". A plain link, because the browser itself must go to the backend, which
 * sends it on to Google and back to /auth/callback.
 */
export function GoogleLink({ next }: { next: string | null }) {
  return (
    <div className="grid gap-4">
      <p className="text-center text-sm text-neutral-600">or</p>
      <a
        href={backendUrl('/auth/google')}
        onClick={() => saveReturnPath(next)}
        className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}
      >
        Continue with Google
      </a>
    </div>
  )
}
