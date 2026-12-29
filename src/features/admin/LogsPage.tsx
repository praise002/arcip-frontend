import { useState } from 'react'
import { DataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import { SelectField, TextField } from '@/components/fields'
import { useAdminList, type LogJob } from '@/features/admin/hooks'
import { JobStatusBadge } from '@/features/research/JobStatusBadge'

export function LogsPage() {
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [offset, setOffset] = useState(0)
  const query = useAdminList<LogJob>(
    '/admin/logs',
    { status, job_type: type, date_from: from, date_to: to },
    offset,
  )
  const reset = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    set(event.target.value)
    setOffset(0)
  }

  return (
    <>
      <PageHeader
        title="Research logs"
        intro="Every research run across all accounts, with what it cost."
      />
      <div className="grid gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <SelectField label="Status" value={status} onChange={reset(setStatus)}>
            <option value="">All</option>
            {['pending', 'running', 'completed', 'failed', 'cancelled'].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </SelectField>
          <SelectField label="Type" value={type} onChange={reset(setType)}>
            <option value="">All</option>
            {['scheduled', 'on_demand', 'alert_scan'].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </SelectField>
          <TextField label="From" type="date" value={from} onChange={reset(setFrom)} />
          <TextField label="To" type="date" value={to} onChange={reset(setTo)} />
        </div>
        <QueryBoundary query={query} label="Loading logs…">
          {({ items, meta }) =>
            items.length === 0 ? (
              <EmptyState title="No runs match" />
            ) : (
              <>
                <DataTable
                  caption="Research runs"
                  rows={items}
                  rowKey={(job) => job.id}
                  columns={[
                    { header: 'When', cell: (job) => new Date(job.created_at).toLocaleString() },
                    { header: 'Competitor', cell: (job) => job.competitor.name },
                    { header: 'Type', cell: (job) => job.job_type },
                    { header: 'Status', cell: (job) => <JobStatusBadge status={job.status} /> },
                    { header: 'Cost', cell: (job) => `$${job.cost_usd.toFixed(4)}` },
                    {
                      header: 'Tokens in / out',
                      cell: (job) => `${job.input_tokens} / ${job.output_tokens}`,
                    },
                    { header: 'Unpriced calls', cell: (job) => job.unpriced_calls },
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
