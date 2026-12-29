import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ErrorState } from '@/components/ErrorState'
import { SelectField, TextField } from '@/components/fields'
import { QueryBoundary } from '@/components/QueryBoundary'
import { applyServerError } from '@/features/auth/formErrors'
import { useRunAllNow, useSaveSchedule, useSchedule } from '@/features/settings/hooks'
import type { Schedule } from '@/lib/api/types'

const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

function timeZones(current: string): string[] {
  const all =
    typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['UTC']
  return all.includes(current) ? all : [current, ...all]
}

type Values = {
  active: boolean
  frequency: 'weekly' | 'daily'
  day_of_week: string
  scheduled_time: string
  timezone: string
  alerts_enabled: boolean
}

function ScheduleForm({ schedule }: { schedule: Schedule }) {
  const save = useSaveSchedule()
  const runAll = useRunAllNow()
  const form = useForm<Values>({
    defaultValues: {
      active: schedule.status === 'active',
      frequency: schedule.frequency,
      day_of_week: schedule.day_of_week ?? '',
      // The server sends HH:MM:SS; the time field and the update use HH:MM.
      scheduled_time: schedule.scheduled_time.slice(0, 5),
      timezone: schedule.timezone,
      alerts_enabled: schedule.alerts_enabled,
    },
  })
  const frequency = useWatch({ control: form.control, name: 'frequency' })
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  async function onSubmit(values: Values) {
    setMessage(null)
    try {
      await save.mutateAsync({
        status: values.active ? 'active' : 'paused',
        frequency: values.frequency,
        // A daily schedule has no day of the week, and the server refuses one.
        ...(values.frequency === 'weekly' && values.day_of_week
          ? { day_of_week: values.day_of_week as (typeof WEEKDAYS)[number] }
          : {}),
        scheduled_time: values.scheduled_time,
        timezone: values.timezone,
        alerts_enabled: values.alerts_enabled,
      })
      setMessage({ ok: true, text: 'Schedule saved.' })
    } catch (error) {
      const outcome = applyServerError(error, form, [])
      if (outcome) setMessage({ ok: false, text: outcome.message })
    }
  }

  return (
    <div className="grid gap-4">
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3">
        {message ? (
          <p
            role={message.ok ? 'status' : 'alert'}
            className={message.ok ? 'text-sm text-green-800' : 'text-sm text-red-800'}
          >
            {message.text}
          </p>
        ) : null}
        <label className="flex items-center gap-2">
          <input type="checkbox" {...form.register('active')} />
          Research my competitors on a schedule
        </label>
        <SelectField label="How often" {...form.register('frequency')}>
          <option value="weekly">Every week</option>
          <option value="daily">Every day</option>
        </SelectField>
        {frequency === 'weekly' ? (
          <SelectField label="Day of the week" {...form.register('day_of_week')}>
            <option value="">Any day</option>
            {WEEKDAYS.map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </SelectField>
        ) : null}
        <TextField label="Time" type="time" {...form.register('scheduled_time')} />
        <SelectField label="Time zone" {...form.register('timezone')}>
          {timeZones(schedule.timezone).map((zone) => (
            <option key={zone} value={zone}>
              {zone}
            </option>
          ))}
        </SelectField>
        <label className="flex items-center gap-2">
          <input type="checkbox" {...form.register('alerts_enabled')} />
          Alert me about important changes between reports
        </label>
        <div>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            Save schedule
          </Button>
        </div>
      </form>
      <div className="grid gap-2 border-t pt-4">
        <p className="text-sm text-neutral-600">
          Want a report now? This researches every competitor and uses one run for each.
        </p>
        <div>
          <Button variant="outline" disabled={runAll.isPending} onClick={() => runAll.mutate()}>
            Research every competitor now
          </Button>
        </div>
        {runAll.isSuccess ? (
          <p role="status" className="text-sm text-green-800">
            Started {runAll.data.job_ids.length} research{' '}
            {runAll.data.job_ids.length === 1 ? 'run' : 'runs'}.
          </p>
        ) : null}
        {runAll.isError ? <ErrorState error={runAll.error} /> : null}
      </div>
    </div>
  )
}

export function ScheduleSection() {
  const query = useSchedule()
  return (
    <Card aria-label="Schedule" className="grid gap-3">
      <h2 className="text-lg font-medium">Schedule</h2>
      <QueryBoundary query={query} label="Loading schedule…">
        {(schedule) => <ScheduleForm schedule={schedule} />}
      </QueryBoundary>
    </Card>
  )
}
