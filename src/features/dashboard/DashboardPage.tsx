import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { ErrorState } from '@/components/ErrorState'
import { PageHeader } from '@/components/PageHeader'
import { SignalBadge } from '@/features/alerts/SignalBadge'
import { useAlerts } from '@/features/alerts/hooks'
import { DeliveryBadge } from '@/features/reports/DeliveryBadge'
import { JobStatusBadge } from '@/features/research/JobStatusBadge'
import { isActive } from '@/features/research/hooks'
import { Onboarding } from '@/features/profile/Onboarding'
import { UsageMeter } from '@/features/profile/UsageMeter'
import { useProfile } from '@/features/profile/useProfile'
import { getPage } from '@/lib/api/queries'
import type { Job, ReportSummary } from '@/lib/api/types'

const RECENT = 5

function Section({
  title,
  to,
  linkLabel,
  children,
}: {
  title: string
  to: string
  linkLabel: string
  children: ReactNode
}) {
  return (
    <Card aria-label={title} className="grid content-start gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-medium">{title}</h2>
        <Link to={to} className="text-sm underline">
          {linkLabel}
        </Link>
      </div>
      {children}
    </Card>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-neutral-600">{children}</p>
}

function LatestReports() {
  const query = useQuery({
    queryKey: ['reports', 'recent'],
    queryFn: ({ signal }) =>
      getPage<ReportSummary>('/reports', { limit: RECENT, offset: 0 }, signal),
  })
  return (
    <Section title="Latest reports" to="/reports" linkLabel="All reports">
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !query.data ? (
        <Empty>Loading…</Empty>
      ) : query.data.items.length === 0 ? (
        <Empty>No reports yet. Run research on a competitor to get the first one.</Empty>
      ) : (
        <ul className="grid gap-2">
          {query.data.items.map((report) => (
            <li key={report.id} className="flex items-center justify-between gap-2">
              <Link to={`/reports/${report.id}`} className="underline">
                {report.competitor.name}
              </Link>
              <span className="flex items-center gap-2 text-sm text-neutral-600">
                {new Date(report.created_at).toLocaleDateString()}
                <DeliveryBadge status={report.delivery_status} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function RecentAlerts() {
  const query = useAlerts(0, RECENT)
  return (
    <Section title="Recent alerts" to="/alerts" linkLabel="All alerts">
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !query.data ? (
        <Empty>Loading…</Empty>
      ) : query.data.items.length === 0 ? (
        <Empty>Nothing has changed that needs your attention.</Empty>
      ) : (
        <ul className="grid gap-2">
          {query.data.items.map((alert) => (
            <li key={alert.id} className="flex items-center gap-2">
              <SignalBadge type={alert.signal_type} />
              <Link to={`/alerts/${alert.id}`} className="underline">
                {alert.competitor.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function RecentResearch() {
  const query = useQuery({
    queryKey: ['jobs', 'list', 'recent'],
    queryFn: ({ signal }) => getPage<Job>('/research/jobs', { limit: RECENT, offset: 0 }, signal),
    refetchInterval: (q) =>
      q.state.data?.items.some((job) => isActive(job.status)) ? 2500 : false,
  })
  return (
    <Section title="Recent research" to="/research" linkLabel="All runs">
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !query.data ? (
        <Empty>Loading…</Empty>
      ) : query.data.items.length === 0 ? (
        <Empty>No research yet.</Empty>
      ) : (
        <ul className="grid gap-2">
          {query.data.items.map((job) => (
            <li key={job.id} className="flex items-center justify-between gap-2">
              <span>{job.competitor.name}</span>
              <JobStatusBadge status={job.status} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

/** The home page: where things stand, at a glance. Each section loads on its own. */
export function DashboardPage() {
  const { data: profile } = useProfile()
  return (
    <>
      <PageHeader
        title="Dashboard"
        intro={
          profile ? `Welcome, ${profile.first_name}.` : 'Competitive intelligence, on a schedule.'
        }
      />
      <div className="grid gap-4">
        <Onboarding />
        <div className="grid gap-4 md:grid-cols-2">
          <LatestReports />
          <RecentAlerts />
          <RecentResearch />
          <UsageMeter />
        </div>
      </div>
    </>
  )
}
