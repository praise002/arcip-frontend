import { ApiError } from '@/lib/api/client'

export const GENERIC_ERROR = 'Something went wrong. Please try again.'

/** Written text for the codes sign-in and rate limiting can return, plus the client's own. */
const MESSAGES: Record<string, string> = {
  unauthorized: 'Please sign in to continue.',
  invalid_token: 'Your session has ended. Please sign in again.',
  access_token_required: 'Your session has ended. Please sign in again.',
  refresh_token_required: 'Your session has ended. Please sign in again.',
  forbidden:
    "This account can't sign in right now. Contact support if you think this is a mistake.",
  account_not_verified: 'Verify your email address before signing in.',
  invalid_email_or_password: 'Wrong email or password.',
  user_already_exists: 'An account with this email already exists.',
  invalid_otp: 'That code is wrong or has expired.',
  invalid_login_code: 'This sign-in has expired. Please try again.',
  invalid_current_password: 'Your current password is wrong.',
  google_auth_failed: 'Google sign-in failed. Please try again.',
  rate_limit_exceeded: 'Too many attempts. Try again in a minute.',
  validation_error: 'Some fields need attention.',
  network_error: "Can't reach the server. Check your connection and try again.",
  bad_response: 'The server sent an unexpected response. Please try again.',
}

export const KNOWN_ERROR_CODES: readonly string[] = Object.keys(MESSAGES)

/** Our wording for a known error code, if there is one. */
export function messageForCode(code: string): string | undefined {
  return MESSAGES[code]
}

/** Text for a person: our wording for a known code, else the server's, else a generic line. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC_ERROR
  return MESSAGES[error.errCode] ?? (error.message.trim() || GENERIC_ERROR)
}
