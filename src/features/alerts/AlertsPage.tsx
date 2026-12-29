import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import { SignalBadge } from '@/features/alerts/SignalBadge'
import { useAlerts } from '@/features/alerts/hooks'

export function AlertsPage() {
  const [offset, setOffset] = useState(0)
  const query = useAlerts(offset)
  return (
    <>
      <PageHeader
        title="Alerts"
        intro="Changes we noticed between reports: a price move, a new feature, news or a post."
      />
      <QueryBoundary query={query} label="Loading alerts…">
        {({ items, meta }) =>
          items.length === 0 ? (
            <EmptyState
              title="No alerts yet"
              action={
                <Link to="/settings" className="underline">
                  Check your alert settings
                </Link>
              }
            >
              When something important changes on a competitor's pages, it shows up here.
            </EmptyState>
          ) : (
            <>
              <ul className="grid gap-3">
                {items.map((alert) => (
                  <li key={alert.id}>
                    <Card className="grid gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <SignalBadge type={alert.signal_type} />
                        <h2 className="font-medium">
                          <Link to={`/alerts/${alert.id}`} className="underline">
                            {alert.competitor.name}
                          </Link>
                        </h2>
                        <span className="text-sm text-neutral-600">
                          {new Date(alert.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-neutral-700">{alert.content}</p>
                    </Card>
                  </li>
                ))}
              </ul>
              <Pagination meta={meta} onOffset={setOffset} />
            </>
          )
        }
      </QueryBoundary>
    </>
  )
}
