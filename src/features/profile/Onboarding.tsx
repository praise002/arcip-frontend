import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { useUsage } from '@/features/profile/useProfile'

/** A short checklist for a new account. Disappears once the first research has run. */
export function Onboarding() {
  const { data } = useUsage()
  if (!data || data.runs_used > 0) return null
  const steps = [
    { done: data.products_used > 0, label: 'Add your product', to: '/products' },
    { done: data.competitors_used > 0, label: 'Add a competitor', to: '/competitors' },
    { done: false, label: 'Run your first research', to: '/competitors' },
  ]
  const next = steps.findIndex((step) => !step.done)
  return (
    <Card aria-label="Getting started" className="grid gap-3">
      <h2 className="font-medium">Get started</h2>
      <ol className="grid gap-2">
        {steps.map((step, index) => (
          <li key={step.label} className="flex items-center gap-2">
            <span aria-hidden="true">{step.done ? '✓' : index + 1}</span>
            {index === next ? (
              <Link to={step.to} className="font-medium underline">
                {step.label}
              </Link>
            ) : (
              <span className={step.done ? 'text-neutral-600 line-through' : undefined}>
                {step.label}
              </span>
            )}
            <span className="sr-only">{step.done ? ' done' : ''}</span>
          </li>
        ))}
      </ol>
    </Card>
  )
}
