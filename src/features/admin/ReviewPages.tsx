import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { Markdown } from '@/components/Markdown'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import {
  useAdminItem,
  useAdminList,
  type ReviewReport,
  type ReviewSummary,
} from '@/features/admin/hooks'

const REASONS: Record<string, string> = {
  low_score: 'Low quality score',
  low_rating: 'Low rating from the user',
}

function Reasons({ reasons }: { reasons: string[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {reasons.map((reason) => (
        <Badge key={reason} tone="warn">
          {REASONS[reason] ?? reason}
        </Badge>
      ))}
    </span>
  )
}

export function ReviewPage() {
  const [offset, setOffset] = useState(0)
  const query = useAdminList<ReviewSummary>('/admin/reports/review', {}, offset)
  return (
    <>
      <PageHeader
        title="Review queue"
        intro="Reports that scored low or were rated low. Opening one is recorded in the audit log."
      />
      <QueryBoundary query={query} label="Loading the queue…">
        {({ items, meta }) =>
          items.length === 0 ? (
            <EmptyState title="Nothing to review" />
          ) : (
            <>
              <DataTable
                caption="Reports to review"
                rows={items}
                rowKey={(report) => report.id}
                columns={[
                  {
                    header: 'When',
                    cell: (report) => new Date(report.created_at).toLocaleDateString(),
                  },
                  {
                    header: 'Competitor',
                    cell: (report) => (
                      <Link to={`/admin/review/${report.id}`} className="underline">
                        {report.competitor.name}
                      </Link>
                    ),
                  },
                  { header: 'Why', cell: (report) => <Reasons reasons={report.reasons} /> },
                  {
                    header: 'Rating',
                    cell: (report) => (report.rating ? `${report.rating} / 5` : '—'),
                  },
                  { header: 'Comment', cell: (report) => report.comment ?? '—' },
                ]}
              />
              <Pagination meta={meta} onOffset={setOffset} />
            </>
          )
        }
      </QueryBoundary>
    </>
  )
}

export function ReviewDetailPage() {
  const { id = '' } = useParams()
  const query = useAdminItem<ReviewReport>(`/admin/reports/review/${id}`)
  return (
    <QueryBoundary query={query} label="Loading report…">
      {(report) => (
        <>
          <PageHeader
            title={`${report.competitor.name} report`}
            intro={
              <span className="flex flex-wrap items-center gap-2">
                <Reasons reasons={report.reasons} />
                {report.rating ? `Rated ${report.rating} / 5` : 'Not rated'}
              </span>
            }
          />
          <div className="grid gap-4">
            {report.comment ? (
              <Card aria-label="User comment">
                <h2 className="font-medium">User comment</h2>
                <p>{report.comment}</p>
              </Card>
            ) : null}
            <Card aria-label="Report">
              <Markdown>{report.content}</Markdown>
            </Card>
            <p className="text-sm">
              <Link to="/admin/review" className="underline">
                Back to the queue
              </Link>
            </p>
          </div>
        </>
      )}
    </QueryBoundary>
  )
}
