import { useState } from 'react'
import { DataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import { TextField } from '@/components/fields'
import { Button } from '@/components/ui/button'
import { useAdminList, type AdminAuditEntry, type UserAuditEntry } from '@/features/admin/hooks'
import { useDebounced } from '@/features/reports/hooks'

type Entry = AdminAuditEntry | UserAuditEntry

/** Both audit logs: what staff did, and what users did to their own accounts. */
export function AuditPage() {
  const [which, setWhich] = useState<'admin' | 'user'>('admin')
  const [action, setAction] = useState('')
  const [email, setEmail] = useState('')
  const [offset, setOffset] = useState(0)
  const debouncedEmail = useDebounced(email.trim())
  const path = which === 'admin' ? '/admin/audit-log' : '/admin/user-audit-log'
  const query = useAdminList<Entry>(
    path,
    { action: action.trim(), actor_email: debouncedEmail },
    offset,
  )

  return (
    <>
      <PageHeader title="Audit log" intro="Who did what, and when." />
      <div className="grid gap-4">
        <div role="group" aria-label="Which log" className="flex gap-2">
          <Button
            variant={which === 'admin' ? 'default' : 'outline'}
            aria-pressed={which === 'admin'}
            onClick={() => {
              setWhich('admin')
              setOffset(0)
            }}
          >
            Admin actions
          </Button>
          <Button
            variant={which === 'user' ? 'default' : 'outline'}
            aria-pressed={which === 'user'}
            onClick={() => {
              setWhich('user')
              setOffset(0)
            }}
          >
            User actions
          </Button>
        </div>
        <div className="flex flex-wrap gap-4">
          <TextField
            label="Action"
            value={action}
            onChange={(event) => {
              setAction(event.target.value)
              setOffset(0)
            }}
          />
          <TextField
            label="Actor email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setOffset(0)
            }}
          />
        </div>
        <QueryBoundary query={query} label="Loading the log…">
          {({ items, meta }) =>
            items.length === 0 ? (
              <EmptyState title="No entries match" />
            ) : (
              <>
                <DataTable
                  caption={which === 'admin' ? 'Admin audit log' : 'User audit log'}
                  rows={items}
                  rowKey={(entry) => entry.id}
                  columns={[
                    {
                      header: 'When',
                      cell: (entry) => new Date(entry.created_at).toLocaleString(),
                    },
                    { header: 'Action', cell: (entry) => entry.action },
                    { header: 'Actor', cell: (entry) => entry.actor_email ?? '—' },
                    {
                      header: 'Target',
                      cell: (entry) =>
                        entry.target_type ? `${entry.target_type} ${entry.target_id ?? ''}` : '—',
                    },
                    { header: 'Changed', cell: (entry) => entry.changed_fields.join(', ') || '—' },
                  ]}
                />
                <Pagination meta={meta} onOffset={setOffset} />
              </>
            )
          }
        </QueryBoundary>
      </div>
    </>
  )
}
