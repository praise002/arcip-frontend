import { Badge, type Tone } from '@/components/ui/badge'

const STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Waiting to start', tone: 'info' },
  running: { label: 'Researching…', tone: 'info' },
  completed: { label: 'Done', tone: 'good' },
  failed: { label: 'Failed', tone: 'bad' },
  cancelled: { label: 'Cancelled', tone: 'warn' },
}

export function JobStatusBadge({ status }: { status: string }) {
  const entry = STATUS[status] ?? { label: status, tone: 'neutral' as const }
  return <Badge tone={entry.tone}>{entry.label}</Badge>
}
