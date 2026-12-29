import { Badge, type Tone } from '@/components/ui/badge'

const DELIVERY: Record<string, { label: string; tone: Tone }> = {
  sent: { label: 'Emailed', tone: 'good' },
  pending: { label: 'Emailing…', tone: 'info' },
  not_sent: { label: 'Not emailed', tone: 'neutral' },
}

export function DeliveryBadge({ status }: { status: string }) {
  const entry = DELIVERY[status] ?? { label: status, tone: 'neutral' as const }
  return <Badge tone={entry.tone}>{entry.label}</Badge>
}

export function ReportStatusBadge({ status }: { status: string }) {
  if (status === 'completed') return null
  return (
    <Badge tone={status === 'failed' ? 'bad' : 'info'}>
      {status === 'failed' ? 'Failed' : 'In progress'}
    </Badge>
  )
}
