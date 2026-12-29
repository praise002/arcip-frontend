import { useId, type ComponentProps, type ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export { TextField } from '@/features/auth/TextField'

type Shared = { label: string; error?: string | undefined; hint?: ReactNode }

function Frame({
  label,
  error,
  hint,
  id,
  children,
}: Shared & { id: string; children: (describedBy: string | undefined) => ReactNode }) {
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children(describedBy || undefined)}
      {hint ? (
        <div id={hintId} className="text-sm text-neutral-600">
          {hint}
        </div>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
}

const control =
  'border-input bg-background w-full rounded-md border px-3 py-1.5 text-base shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-red-600'

export function SelectField({
  label,
  error,
  hint,
  children,
  ...props
}: Omit<ComponentProps<'select'>, 'id'> & Shared) {
  const id = useId()
  return (
    <Frame label={label} error={error} hint={hint} id={id}>
      {(describedBy) => (
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(control, 'h-9')}
          {...props}
        >
          {children}
        </select>
      )}
    </Frame>
  )
}

export function TextareaField({
  label,
  error,
  hint,
  ...props
}: Omit<ComponentProps<'textarea'>, 'id'> & Shared) {
  const id = useId()
  return (
    <Frame label={label} error={error} hint={hint} id={id}>
      {(describedBy) => (
        <textarea
          id={id}
          rows={3}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={control}
          {...props}
        />
      )}
    </Frame>
  )
}
