import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const TONES = {
  neutral: 'bg-neutral-100 text-neutral-800',
  good: 'bg-green-100 text-green-900',
  warn: 'bg-amber-100 text-amber-900',
  bad: 'bg-red-100 text-red-900',
  info: 'bg-blue-100 text-blue-900',
} as const

export type Tone = keyof typeof TONES

export function Badge({
  tone = 'neutral',
  className,
  ...props
}: ComponentProps<'span'> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        'inline-block rounded-full px-2 py-0.5 text-xs font-medium',
        TONES[tone],
        className,
      )}
      {...props}
    />
  )
}
