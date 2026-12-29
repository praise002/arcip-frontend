import type { ReactNode } from 'react'
import { safeHref } from '@/lib/url'

/** A link to another site. Anything that is not a plain web address is shown as text. */
export function ExternalLink({
  href,
  children,
}: {
  href: string | null | undefined
  children?: ReactNode
}) {
  const safe = safeHref(href)
  if (!safe) return <span>{children ?? href}</span>
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className="underline">
      {children ?? safe}
    </a>
  )
}
