import { Link, useParams } from 'react-router'
import { Card } from '@/components/ui/card'
import { ExternalLink } from '@/components/ExternalLink'
import { PageHeader } from '@/components/PageHeader'
import { QueryBoundary } from '@/components/QueryBoundary'
import { SignalBadge } from '@/features/alerts/SignalBadge'
import { useAlert } from '@/features/alerts/hooks'

export function AlertPage() {
  const { id = '' } = useParams()
  const query = useAlert(id)
  return (
    <QueryBoundary query={query} label="Loading alert…">
      {(alert) => (
        <>
          <PageHeader
            title={`Alert: ${alert.competitor.name}`}
            intro={
              <span className="flex flex-wrap items-center gap-2">
                <SignalBadge type={alert.signal_type} />
                {new Date(alert.created_at).toLocaleString()}
              </span>
            }
          />
          <div className="grid gap-4">
            <Card aria-label="Alert">
              {/* Plain text: it comes from a model reading the web. */}
              <p className="whitespace-pre-wrap">{alert.content}</p>
              {alert.source_url ? (
                <p className="mt-3 text-sm">
                  Source: <ExternalLink href={alert.source_url} />
                </p>
              ) : null}
            </Card>
            <p className="flex gap-4 text-sm">
              <Link to={`/competitors/${alert.competitor.id}`} className="underline">
                About {alert.competitor.name}
              </Link>
              <Link to="/alerts" className="underline">
                Back to alerts
              </Link>
            </p>
          </div>
        </>
      )}
    </QueryBoundary>
  )
}
