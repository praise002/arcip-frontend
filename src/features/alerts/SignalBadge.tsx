import { Badge, type Tone } from '@/components/ui/badge'

const SIGNALS: Record<string, { label: string; tone: Tone }> = {
  pricing: { label: 'Pricing', tone: 'warn' },
  feature: { label: 'Feature', tone: 'info' },
  news: { label: 'News', tone: 'neutral' },
  social: { label: 'Social', tone: 'good' },
}

export function SignalBadge({ type }: { type: string }) {
  const entry = SIGNALS[type] ?? { label: type, tone: 'neutral' as const }
  return <Badge tone={entry.tone}>{entry.label}</Badge>
}
