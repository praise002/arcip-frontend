import { useState } from 'react'
import { Button } from '@/components/ui/button'

/** A destructive action that asks first, inline, without a modal. */
export function ConfirmButton({
  label,
  question,
  confirmLabel = label,
  onConfirm,
  disabled,
}: {
  label: string
  question: string
  confirmLabel?: string
  onConfirm: () => void
  disabled?: boolean
}) {
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return (
      <Button variant="outline" disabled={disabled} onClick={() => setAsking(true)}>
        {label}
      </Button>
    )
  }
  return (
    <span role="group" aria-label={question} className="flex flex-wrap items-center gap-2">
      <span className="text-sm">{question}</span>
      <Button
        variant="destructive"
        disabled={disabled}
        onClick={() => {
          setAsking(false)
          onConfirm()
        }}
      >
        {confirmLabel}
      </Button>
      <Button variant="outline" onClick={() => setAsking(false)}>
        Cancel
      </Button>
    </span>
  )
}
