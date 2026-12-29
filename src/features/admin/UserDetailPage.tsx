import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmButton } from '@/components/ConfirmButton'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { QueryBoundary } from '@/components/QueryBoundary'
import { SelectField } from '@/components/fields'
import { useAdminItem, useUserAction, type AdminUserDetail } from '@/features/admin/hooks'
import { ReasonAction } from '@/features/admin/ReasonAction'
import { UserStatusBadge } from '@/features/admin/UsersPage'

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-neutral-600">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

const date = (value: string | null) => (value ? new Date(value).toLocaleString() : '—')

function Detail({ user }: { user: AdminUserDetail }) {
  const act = useUserAction(user.id)
  const [plan, setPlan] = useState<string>(user.plan)
  const [done, setDone] = useState<string | null>(null)

  function run(message: string, input: Parameters<typeof act.mutate>[0]) {
    setDone(null)
    act.mutate(input, { onSuccess: () => setDone(message) })
  }

  return (
    <>
      <PageHeader
        title={`${user.first_name} ${user.last_name}`.trim() || user.email}
        intro={
          <span className="flex flex-wrap items-center gap-2">
            {user.email} <UserStatusBadge status={user.status} />
          </span>
        }
      />
      <div className="grid gap-4">
        <Card aria-label="Account">
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Fact label="Plan" value={user.plan} />
            <Fact label="Email verified" value={user.is_email_verified ? 'Yes' : 'No'} />
            <Fact label="Sign-in methods" value={user.sign_in_methods.join(', ') || '—'} />
            <Fact label="Schedule" value={user.schedule_status ?? 'none'} />
            <Fact label="Competitors" value={user.competitors} />
            <Fact label="Research runs" value={user.jobs} />
            <Fact label="Reports" value={user.reports} />
            <Fact label="Model cost" value={`$${user.model_cost_usd.toFixed(2)}`} />
            <Fact label="Joined" value={date(user.created_at)} />
            <Fact label="Disabled" value={date(user.disabled_at)} />
            <Fact label="Deletion requested" value={date(user.deletion_requested_at)} />
            <Fact label="Erased after" value={date(user.erase_after)} />
          </dl>
          {user.admin_reason ? (
            <p className="mt-3 text-sm">
              <span className="text-neutral-600">Last admin reason:</span> {user.admin_reason}
            </p>
          ) : null}
        </Card>

        {act.isError ? <ErrorState error={act.error} /> : null}
        {done ? (
          <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-900">
            {done}
          </p>
        ) : null}

        <Card aria-label="Actions" className="grid gap-4">
          <h2 className="font-medium">Actions</h2>
          <div className="flex flex-wrap items-end gap-2">
            <SelectField
              label="Plan"
              value={plan}
              onChange={(event) => setPlan(event.target.value)}
            >
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </SelectField>
            <Button
              variant="outline"
              disabled={act.isPending || plan === user.plan}
              onClick={() =>
                run('Plan changed.', { action: 'plan', method: 'put', body: { plan } })
              }
            >
              Change plan
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {user.status === 'disabled' ? (
              <Button
                variant="outline"
                disabled={act.isPending}
                onClick={() => run('Account enabled.', { action: 'enable' })}
              >
                Enable account
              </Button>
            ) : (
              <ReasonAction
                label="Disable account"
                description="They are signed out and cannot sign in. The reason is kept in the audit log."
                disabled={act.isPending}
                onConfirm={(reason) =>
                  run('Account disabled.', { action: 'disable', body: { reason } })
                }
              />
            )}
            {user.status === 'pending_deletion' ? (
              <Button
                variant="outline"
                disabled={act.isPending}
                onClick={() => run('Deletion cancelled.', { action: 'cancel-deletion' })}
              >
                Cancel deletion
              </Button>
            ) : (
              <ReasonAction
                label="Delete account"
                description="Starts the deletion grace period. The reason is kept in the audit log."
                disabled={act.isPending}
                onConfirm={(reason) =>
                  run('Deletion started.', { action: '', method: 'delete', body: { reason } })
                }
              />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <ConfirmButton
              label="Reset run count"
              question="Reset this user's research runs?"
              disabled={act.isPending}
              onConfirm={() => run('Runs reset.', { action: 'reset-runs' })}
            />
            <ConfirmButton
              label="Sign out everywhere"
              question="End all of this user's sessions?"
              disabled={act.isPending}
              onConfirm={() => run('Sessions ended.', { action: 'revoke-sessions' })}
            />
            <ConfirmButton
              label="Send password reset"
              question="Email this user a password reset?"
              disabled={act.isPending}
              onConfirm={() => run('Password reset sent.', { action: 'password-reset' })}
            />
          </div>
        </Card>
        <p className="text-sm">
          <Link to="/admin/users" className="underline">
            Back to users
          </Link>
        </p>
      </div>
    </>
  )
}

export function UserDetailPage() {
  const { id = '' } = useParams()
  const query = useAdminItem<AdminUserDetail>(`/admin/users/${id}`)
  return (
    <QueryBoundary query={query} label="Loading user…">
      {(user) => <Detail key={user.updated_at} user={user} />}
    </QueryBoundary>
  )
}
