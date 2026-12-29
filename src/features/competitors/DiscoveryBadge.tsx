import { Badge, type Tone } from '@/components/ui/badge'

const LABELS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'Waiting to find pages', tone: 'info' },
  discovering: { label: 'Finding pages…', tone: 'info' },
  ready: { label: 'Ready', tone: 'good' },
  failed: { label: 'No pages found', tone: 'bad' },
}

export function DiscoveryBadge({ status }: { status: string }) {
  const entry = LABELS[status] ?? { label: status, tone: 'neutral' as const }
  return <Badge tone={entry.tone}>{entry.label}</Badge>
}
