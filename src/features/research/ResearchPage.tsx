import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import { JobStatusBadge } from '@/features/research/JobStatusBadge'
import { useJobs } from '@/features/research/hooks'
import { UsageMeter } from '@/features/profile/UsageMeter'

const TYPES: Record<string, string> = {
  scheduled: 'Scheduled',
  on_demand: 'Run by you',
  alert_scan: 'Alert scan',
}

export function ResearchPage() {
  const [offset, setOffset] = useState(0)
  const query = useJobs(offset)
  return (
    <>
      <PageHeader
        title="Research"
        intro="Every research run, newest first. Start one from a competitor's page."
      />
      <div className="grid gap-4">
        <UsageMeter only={['runs']} />
        <QueryBoundary query={query} label="Loading research runs…">
          {({ items, meta }) =>
            items.length === 0 ? (
              <EmptyState
                title="No research yet"
                action={
                  <Link to="/competitors" className="underline">
                    Choose a competitor
                  </Link>
                }
              >
                Runs appear here when you start one or your schedule runs.
              </EmptyState>
            ) : (
              <>
                <ul className="grid gap-3">
                  {items.map((job) => (
                    <li key={job.id}>
                      <Card className="flex flex-wrap items-center justify-between gap-3">
                        <div className="grid gap-1">
                          <h2 className="font-medium">
                            <Link to={`/competitors/${job.competitor.id}`} className="underline">
                              {job.competitor.name}
                            </Link>
                          </h2>
                          <p className="text-sm text-neutral-600">
                            {TYPES[job.job_type] ?? job.job_type} ·{' '}
                            {new Date(job.created_at).toLocaleString()}
                          </p>
                        </div>
                        <JobStatusBadge status={job.status} />
                      </Card>
                    </li>
                  ))}
                </ul>
                <Pagination meta={meta} onOffset={setOffset} />
              </>
            )
          }
        </QueryBoundary>
      </div>
    </>
  )
}
