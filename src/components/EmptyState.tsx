import type { ReactNode } from 'react'

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="grid justify-items-center gap-2 rounded-lg border border-dashed bg-white p-10 text-center">
      <h2 className="text-lg font-medium">{title}</h2>
      {children ? <p className="max-w-md text-neutral-600">{children}</p> : null}
      {action}
    </div>
  )
}
