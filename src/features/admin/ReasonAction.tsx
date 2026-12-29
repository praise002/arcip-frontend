import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { TextareaField } from '@/components/fields'

/** An admin action that must say why: it is written to the audit log with the reason. */
export function ReasonAction({
  label,
  description,
  disabled,
  onConfirm,
}: {
  label: string
  description: string
  disabled?: boolean
  onConfirm: (reason: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [missing, setMissing] = useState(false)

  if (!open) {
    return (
      <Button variant="outline" disabled={disabled} onClick={() => setOpen(true)}>
        {label}
      </Button>
    )
  }
  return (
    <form
      aria-label={label}
      noValidate
      className="grid gap-2 rounded-md border p-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!reason.trim()) return setMissing(true)
        onConfirm(reason.trim())
        setOpen(false)
        setReason('')
      }}
    >
      <p className="text-sm text-neutral-600">{description}</p>
      <TextareaField
        label="Reason"
        value={reason}
        maxLength={500}
        error={missing ? 'Give a reason' : undefined}
        onChange={(event) => {
          setReason(event.target.value)
          setMissing(false)
        }}
      />
      <div className="flex gap-2">
        <Button type="submit" variant="destructive" disabled={disabled}>
          {label}
        </Button>
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
