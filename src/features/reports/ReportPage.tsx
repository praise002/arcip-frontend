import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ErrorState } from '@/components/ErrorState'
import { Markdown } from '@/components/Markdown'
import { PageHeader } from '@/components/PageHeader'
import { QueryBoundary } from '@/components/QueryBoundary'
import { DeliveryBadge, ReportStatusBadge } from '@/features/reports/DeliveryBadge'
import { FeedbackForm } from '@/features/reports/FeedbackForm'
import { useReport, useResend } from '@/features/reports/hooks'
import type { Report } from '@/lib/api/types'

function Detail({ report }: { report: Report }) {
  const resend = useResend(report.id)
  const canResend = report.status === 'completed' && report.delivery_status === 'not_sent'
  return (
    <>
      <PageHeader
        title={`${report.competitor.name} report`}
        intro={
          <span className="flex flex-wrap items-center gap-2">
            {new Date(report.created_at).toLocaleString()} · {report.sources_count} sources
            <ReportStatusBadge status={report.status} />
            <DeliveryBadge status={report.delivery_status} />
          </span>
        }
        actions={
          canResend ? (
            <Button variant="outline" disabled={resend.isPending} onClick={() => resend.mutate()}>
              Email me this report
            </Button>
          ) : null
        }
      />
      <div className="grid gap-4">
        {resend.isError ? <ErrorState error={resend.error} /> : null}
        {resend.isSuccess ? (
          <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-900">
            We are emailing this report to you.
          </p>
        ) : null}
        <Card aria-label="Report">
          {report.status === 'failed' ? (
            <p>This report could not be written. Try running the research again.</p>
          ) : report.content ? (
            <Markdown>{report.content}</Markdown>
          ) : (
            <p className="text-neutral-600">This report is still being written.</p>
          )}
        </Card>
        {report.status === 'completed' ? (
          <Card>
            <FeedbackForm reportId={report.id} feedback={report.feedback} />
          </Card>
        ) : null}
        <p className="text-sm">
          <Link to="/reports" className="underline">
            Back to reports
          </Link>
        </p>
      </div>
    </>
  )
}

export function ReportPage() {
  const { id = '' } = useParams()
  const query = useReport(id)
  return (
    <QueryBoundary query={query} label="Loading report…">
      {(report) => <Detail report={report} />}
    </QueryBoundary>
  )
}
