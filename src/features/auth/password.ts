export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 64

export type PasswordRuleId = 'length' | 'upper' | 'lower' | 'digit' | 'symbol'
export type PasswordRule = { id: PasswordRuleId; label: string; met: boolean }

/**
 * The rules the backend enforces, for a live hint. The backend also checks how easy the password
 * is to guess; that needs its word lists, so only the server can say, and its message is shown.
 */
export function passwordRules(value: string): PasswordRule[] {
  const length = [...value].length
  return [
    {
      id: 'length',
      label: `At least ${PASSWORD_MIN} characters`,
      met: length >= PASSWORD_MIN && length <= PASSWORD_MAX,
    },
    { id: 'upper', label: 'An upper case letter', met: /[A-Z]/.test(value) },
    { id: 'lower', label: 'A lower case letter', met: /[a-z]/.test(value) },
    { id: 'digit', label: 'A digit', met: /\d/.test(value) },
    { id: 'symbol', label: 'A symbol', met: /[^A-Za-z0-9\s]/.test(value) },
  ]
}

export function passwordValid(value: string): boolean {
  return passwordRules(value).every((rule) => rule.met)
}
