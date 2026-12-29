import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ErrorState'
import { TextareaField } from '@/components/fields'
import { useRate } from '@/features/reports/hooks'
import type { Feedback } from '@/lib/api/types'

/** Rate a report from 1 to 5, once. After that the rating is shown instead. */
export function FeedbackForm({
  reportId,
  feedback,
}: {
  reportId: string
  feedback: Feedback | null
}) {
  const rate = useRate(reportId)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [missing, setMissing] = useState(false)

  if (feedback) {
    return (
      <section aria-label="Your rating" className="grid gap-1">
        <h2 className="font-medium">Your rating</h2>
        <p>{feedback.rating} out of 5</p>
        {feedback.comment ? <p className="text-neutral-700">{feedback.comment}</p> : null}
      </section>
    )
  }

  return (
    <form
      aria-label="Rate this report"
      noValidate
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (rating === 0) return setMissing(true)
        rate.mutate({ rating, comment: comment.trim() || null })
      }}
    >
      <fieldset className="grid gap-2">
        <legend className="font-medium">How useful was this report?</legend>
        <div className="flex gap-3">
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="flex items-center gap-1">
              <input
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => {
                  setRating(value)
                  setMissing(false)
                }}
              />
              <span>
                {value}
                <span className="sr-only"> out of 5</span>
              </span>
            </label>
          ))}
        </div>
        {missing ? (
          <p role="alert" className="text-sm text-red-700">
            Choose a rating from 1 to 5
          </p>
        ) : null}
      </fieldset>
      <TextareaField
        label="Comment (optional)"
        value={comment}
        maxLength={1000}
        onChange={(event) => setComment(event.target.value)}
      />
      {rate.isError ? <ErrorState error={rate.error} /> : null}
      <div>
        <Button type="submit" disabled={rate.isPending}>
          Send rating
        </Button>
      </div>
    </form>
  )
}
