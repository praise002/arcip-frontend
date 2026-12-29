import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ErrorState } from '@/components/ErrorState'
import { useUsage } from '@/features/profile/useProfile'

type Key = 'products' | 'competitors' | 'runs'

function Meter({
  label,
  used,
  allowed,
  note,
}: {
  label: string
  used: number
  allowed: number
  note?: string
}) {
  const full = allowed > 0 && used >= allowed
  return (
    <div className="grid gap-1">
      <div className="flex justify-between text-sm">
        <label htmlFor={`meter-${label}`}>{label}</label>
        <span>
          {used} of {allowed}
        </span>
      </div>
      <meter
        id={`meter-${label}`}
        min={0}
        max={Math.max(allowed, 1)}
        value={Math.min(used, Math.max(allowed, 1))}
        aria-label={`${label}: ${used} of ${allowed} used`}
        className="h-2 w-full"
      />
      {full ? <p className="text-xs text-amber-800">Limit reached on your plan.</p> : null}
      {note ? <p className="text-xs text-neutral-600">{note}</p> : null}
    </div>
  )
}

/** What the plan allows and how much is used. `only` shows a subset. */
export function UsageMeter({ only }: { only?: Key[] }) {
  const { data, isError, error, refetch } = useUsage()
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (!data) return null
  const show = (key: Key) => !only || only.includes(key)
  const resets = data.resets_at ? new Date(data.resets_at).toLocaleDateString() : null
  return (
    <Card aria-label="Plan usage" className="grid gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Plan usage</h2>
        <Badge tone={data.plan === 'paid' ? 'good' : 'neutral'}>
          {data.plan === 'paid' ? 'Paid plan' : 'Free plan'}
        </Badge>
      </div>
      {show('products') ? (
        <Meter label="Products" used={data.products_used} allowed={data.products_allowed} />
      ) : null}
      {show('competitors') ? (
        <Meter
          label="Competitors"
          used={data.competitors_used}
          allowed={data.competitors_allowed}
        />
      ) : null}
      {show('runs') ? (
        <Meter
          label="Research runs"
          used={data.runs_used}
          allowed={data.runs_allowed}
          note={resets ? `Resets on ${resets}` : undefined}
        />
      ) : null}
    </Card>
  )
}
