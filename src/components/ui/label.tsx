import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Label({ className, ...props }: ComponentProps<'label'>) {
  return (
    // The caller passes `htmlFor`; this component only styles the label.
    // eslint-disable-next-line jsx-a11y/label-has-associated-control
    <label className={cn('text-sm leading-none font-medium select-none', className)} {...props} />
  )
}
