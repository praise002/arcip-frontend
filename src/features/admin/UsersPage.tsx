import { useState } from 'react'
import { Link } from 'react-router'
import { Badge, type Tone } from '@/components/ui/badge'
import { DataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import { SelectField } from '@/components/fields'
import { useAdminList, type AdminUser } from '@/features/admin/hooks'
import { useDebounced } from '@/features/reports/hooks'

const STATUS: Record<string, { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'good' },
  disabled: { label: 'Disabled', tone: 'bad' },
  pending_deletion: { label: 'Pending deletion', tone: 'warn' },
}

export function UserStatusBadge({ status }: { status: string }) {
  const entry = STATUS[status] ?? { label: status, tone: 'neutral' as const }
  return <Badge tone={entry.tone}>{entry.label}</Badge>
}

export function UsersPage() {
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')
  const [offset, setOffset] = useState(0)
  const search = useDebounced(text.trim())
  const query = useAdminList<AdminUser>('/admin/users', { search, status }, offset)

  return (
    <>
      <PageHeader title="Users" intro="Every account. Open one to act on it." />
      <div className="grid gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="user-search">Search by name or email</Label>
            <Input
              id="user-search"
              type="search"
              value={text}
              onChange={(event) => {
                setText(event.target.value)
                setOffset(0)
              }}
            />
          </div>
          <SelectField
            label="Status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setOffset(0)
            }}
          >
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
            <option value="pending_deletion">Pending deletion</option>
          </SelectField>
        </div>
        <QueryBoundary query={query} label="Loading users…">
          {({ items, meta }) =>
            items.length === 0 ? (
              <EmptyState title="No users match" />
            ) : (
              <>
                <DataTable
                  caption="Users"
                  rows={items}
                  rowKey={(user) => user.id}
                  columns={[
                    {
                      header: 'Email',
                      cell: (user) => (
                        <Link to={`/admin/users/${user.id}`} className="underline">
                          {user.email}
                        </Link>
                      ),
                    },
                    {
                      header: 'Name',
                      cell: (user) => `${user.first_name} ${user.last_name}`.trim(),
                    },
                    { header: 'Plan', cell: (user) => user.plan },
                    { header: 'Status', cell: (user) => <UserStatusBadge status={user.status} /> },
                    {
                      header: 'Joined',
                      cell: (user) => new Date(user.created_at).toLocaleDateString(),
                    },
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
