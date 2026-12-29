import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmButton } from '@/components/ConfirmButton'
import { ErrorState } from '@/components/ErrorState'
import { ExternalLink } from '@/components/ExternalLink'
import { TextField } from '@/components/fields'
import { PageHeader } from '@/components/PageHeader'
import { QueryBoundary } from '@/components/QueryBoundary'
import { applyServerError } from '@/features/auth/formErrors'
import { DiscoveryBadge } from '@/features/competitors/DiscoveryBadge'
import {
  isDiscovering,
  useCompetitor,
  useDeleteCompetitor,
  useDiscover,
  useUpdateCompetitor,
} from '@/features/competitors/hooks'
import { RunResearchButton } from '@/features/research/RunResearchButton'
import type { Competitor } from '@/lib/api/types'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(100, 'Use 100 characters or fewer'),
  main_url: z
    .string()
    .trim()
    .regex(/^https?:\/\/\S+$/i, 'Enter a web address starting with https://'),
})
type Values = z.infer<typeof schema>

function EditForm({ competitor, onDone }: { competitor: Competitor; onDone: () => void }) {
  const update = useUpdateCompetitor(competitor.id)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: competitor.name, main_url: competitor.main_url },
  })
  const [formError, setFormError] = useState<string | null>(null)
  async function onSubmit(values: Values) {
    setFormError(null)
    try {
      await update.mutateAsync(values)
      onDone()
    } catch (error) {
      const outcome = applyServerError(error, form, ['name', 'main_url'])
      if (outcome) setFormError(outcome.message)
    }
  }
  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3">
      {formError ? (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
          {formError}
        </p>
      ) : null}
      <TextField
        label="Competitor name"
        error={form.formState.errors.name?.message}
        {...form.register('name')}
      />
      <TextField
        label="Their website"
        type="url"
        error={form.formState.errors.main_url?.message}
        {...form.register('main_url')}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          Save changes
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function Detail({ competitor }: { competitor: Competitor }) {
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const discover = useDiscover(competitor.id)
  const remove = useDeleteCompetitor()
  const working = isDiscovering(competitor.discovery_status)

  return (
    <>
      <PageHeader
        title={competitor.name}
        intro={<ExternalLink href={competitor.main_url} />}
        actions={<RunResearchButton competitor={competitor} />}
      />
      <div className="grid gap-4">
        <Card
          className="flex flex-wrap items-center justify-between gap-3"
          aria-label="Page discovery"
        >
          <div className="grid gap-1">
            <div className="flex items-center gap-2">
              <h2 className="font-medium">Pages we watch</h2>
              <DiscoveryBadge status={competitor.discovery_status} />
            </div>
            {working ? (
              <p role="status" className="text-sm text-neutral-600">
                Finding their pricing, features, news and social pages. This can take a minute.
              </p>
            ) : null}
            {competitor.discovery_status === 'failed' ? (
              <p className="text-sm text-red-800">
                We could not find pages for this competitor. Check the address and try again.
              </p>
            ) : null}
          </div>
          <Button
            variant="outline"
            disabled={working || discover.isPending}
            onClick={() => discover.mutate()}
          >
            Find pages again
          </Button>
        </Card>
        {discover.isError ? <ErrorState error={discover.error} /> : null}

        {competitor.sources.length > 0 ? (
          <Card aria-label="Sources">
            <ul className="grid gap-2">
              {competitor.sources.map((source) => (
                <li key={source.id} className="flex flex-wrap items-center gap-2">
                  <Badge>{source.source_type}</Badge>
                  <ExternalLink href={source.url} />
                  <span className="text-xs text-neutral-600">
                    {source.last_scraped_at
                      ? `Read ${new Date(source.last_scraped_at).toLocaleDateString()}`
                      : 'Not read yet'}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        <Card aria-label="Manage competitor" className="grid gap-3">
          {editing ? (
            <EditForm competitor={competitor} onDone={() => setEditing(false)} />
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setEditing(true)}>
                Edit
              </Button>
              <ConfirmButton
                label="Delete"
                question={`Delete ${competitor.name} and its reports?`}
                confirmLabel="Yes, delete"
                disabled={remove.isPending}
                onConfirm={() =>
                  remove.mutate(competitor.id, { onSuccess: () => void navigate('/competitors') })
                }
              />
            </div>
          )}
          {remove.isError ? <ErrorState error={remove.error} /> : null}
        </Card>
        <p className="text-sm">
          <Link to="/competitors" className="underline">
            Back to competitors
          </Link>
        </p>
      </div>
    </>
  )
}

export function CompetitorDetailPage() {
  const { id = '' } = useParams()
  const query = useCompetitor(id)
  return (
    <QueryBoundary query={query} label="Loading competitor…">
      {(competitor) => <Detail competitor={competitor} />}
    </QueryBoundary>
  )
}
