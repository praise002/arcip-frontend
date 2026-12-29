import { passwordRules } from '@/features/auth/password'

/** The password rules with a tick beside each one that is met, updated as the person types. */
export function PasswordRules({ value }: { value: string }) {
  return (
    <ul aria-label="Password rules" className="grid gap-0.5">
      {passwordRules(value).map((rule) => (
        <li key={rule.id} className={rule.met ? 'text-green-800' : undefined}>
          <span aria-hidden="true">{rule.met ? '✓' : '○'}</span> {rule.label}
          <span className="sr-only">{rule.met ? ' met' : ' not met'}</span>
        </li>
      ))}
    </ul>
  )
}
