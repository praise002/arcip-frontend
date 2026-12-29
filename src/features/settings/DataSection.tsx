import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmButton } from '@/components/ConfirmButton'
import { ErrorState } from '@/components/ErrorState'
import { api } from '@/lib/api/client'
import { useSession } from '@/lib/auth/context'
import { downloadJson } from '@/lib/download'

export function DataSection() {
  const { signOut } = useSession()
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null)
  const [error, setError] = useState<unknown>(null)

  async function onExport() {
    setError(null)
    setBusy('export')
    try {
      const result = await api.get<unknown>('/profile/export')
      downloadJson('arcip-export.json', result.data)
    } catch (caught) {
      setError(caught)
    } finally {
      setBusy(null)
    }
  }

  async function onDelete() {
    setError(null)
    setBusy('delete')
    try {
      const result = await api.delete<{ erase_after: string }>('/profile')
      const date = new Date(result.data.erase_after).toLocaleDateString()
      // The account is disabled at once, so the tokens are already dead.
      signOut({
        explicit: true,
        notice: `Your account was deleted. Your data is erased on ${date}. Sign in before then to restore it.`,
      })
    } catch (caught) {
      setError(caught)
      setBusy(null)
    }
  }

  return (
    <Card aria-label="Your data" className="grid gap-4">
      <h2 className="text-lg font-medium">Your data</h2>
      {error ? <ErrorState error={error} /> : null}
      <div className="grid gap-2">
        <p className="text-sm text-neutral-600">
          Download everything we hold about you: profile, schedule, products, competitors, reports
          and alerts.
        </p>
        <div>
          <Button variant="outline" disabled={busy !== null} onClick={() => void onExport()}>
            Download my data
          </Button>
        </div>
      </div>
      <div className="grid gap-2 border-t pt-4">
        <h3 className="font-medium">Delete my account</h3>
        <p className="text-sm text-neutral-600">
          You are signed out and research stops at once. Your data is erased after 30 days. Signing
          in again before then restores your account, with the schedule paused.
        </p>
        <div>
          <ConfirmButton
            label="Delete my account"
            question="Delete your account?"
            confirmLabel="Yes, delete my account"
            disabled={busy !== null}
            onConfirm={() => void onDelete()}
          />
        </div>
      </div>
    </Card>
  )
}
