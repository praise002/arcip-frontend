import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/EmptyState'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import { DeliveryBadge, ReportStatusBadge } from '@/features/reports/DeliveryBadge'
import { useDebounced, useReports } from '@/features/reports/hooks'

export function ReportsPage() {
  const [text, setText] = useState('')
  const [offset, setOffset] = useState(0)
  const search = useDebounced(text.trim())
  const query = useReports(search, offset)

  return (
    <>
      <PageHeader title="Reports" intro="What we found out about your competitors, newest first." />
      <div className="grid gap-4">
        <div className="grid max-w-sm gap-1.5">
          <Label htmlFor="report-search">Search reports</Label>
          <Input
            id="report-search"
            type="search"
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setOffset(0)
            }}
          />
        </div>
        <QueryBoundary query={query} label="Loading reports…">
          {({ items, meta }) =>
            items.length === 0 ? (
              search ? (
                <EmptyState title="No reports match your search">
                  Try different words, or clear the search.
                </EmptyState>
              ) : (
                <EmptyState
                  title="No reports yet"
                  action={
                    <Link to="/competitors" className="underline">
                      Run research on a competitor
                    </Link>
                  }
                >
                  Your first report appears here when research finishes.
                </EmptyState>
              )
            ) : (
              <>
                <ul className="grid gap-3">
                  {items.map((report) => (
                    <li key={report.id}>
                      <Card className="flex flex-wrap items-center justify-between gap-3">
                        <div className="grid gap-1">
                          <h2 className="font-medium">
                            <Link to={`/reports/${report.id}`} className="underline">
                              {report.competitor.name}
                            </Link>
                          </h2>
                          <p className="text-sm text-neutral-600">
                            {new Date(report.created_at).toLocaleDateString()} ·{' '}
                            {report.sources_count} sources
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <ReportStatusBadge status={report.status} />
                          <DeliveryBadge status={report.delivery_status} />
                        </div>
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
