import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ErrorState'
import { JobStatusBadge } from '@/features/research/JobStatusBadge'
import { isActive, useJob, useTriggerResearch } from '@/features/research/hooks'
import type { Competitor } from '@/lib/api/types'

function Progress({ jobId }: { jobId: string }) {
  const job = useJob(jobId)
  const status = job.data?.status ?? 'pending'
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 text-sm">
      <JobStatusBadge status={status} />
      {isActive(status) ? <span>This takes a few minutes. You can leave this page.</span> : null}
      {status === 'completed' ? (
        <Link to="/reports" className="underline">
          View the report
        </Link>
      ) : null}
      {status === 'failed' ? <span>The research did not finish. It was not counted.</span> : null}
    </div>
  )
}

/** Start a research run for a competitor and follow it until it finishes. */
export function RunResearchButton({ competitor }: { competitor: Competitor }) {
  const trigger = useTriggerResearch()
  const [jobId, setJobId] = useState<string | null>(null)
  const ready = competitor.discovery_status === 'ready'

  return (
    <div className="grid justify-items-end gap-2">
      <Button
        disabled={!ready || trigger.isPending}
        title={ready ? undefined : 'Wait until we have found their pages'}
        onClick={() => trigger.mutate(competitor.id, { onSuccess: (job) => setJobId(job.job_id) })}
      >
        Run research now
      </Button>
      {trigger.isError ? <ErrorState error={trigger.error} /> : null}
      {jobId ? <Progress jobId={jobId} /> : null}
    </div>
  )
}
