import { Button } from '@/components/ui/button'
import type { PageMeta } from '@/lib/api/types'

/** Previous and next for an offset-paged list. Hidden when everything fits on one page. */
export function Pagination({
  meta,
  onOffset,
}: {
  meta: PageMeta
  onOffset: (offset: number) => void
}) {
  if (meta.total <= meta.limit) return null
  const first = meta.offset + 1
  const last = Math.min(meta.offset + meta.limit, meta.total)
  return (
    <nav aria-label="Pages" className="flex items-center justify-between pt-4 text-sm">
      <p aria-live="polite">
        {first}–{last} of {meta.total}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          disabled={meta.offset === 0}
          onClick={() => onOffset(Math.max(0, meta.offset - meta.limit))}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          disabled={last >= meta.total}
          onClick={() => onOffset(meta.offset + meta.limit)}
        >
          Next
        </Button>
      </div>
    </nav>
  )
}
