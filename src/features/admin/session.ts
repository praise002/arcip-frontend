import { ADMIN_SESSION, connectApi, createSession } from '@/lib/auth/session'

const EMAIL_KEY = 'arcip.admin.email'

/** The admin session. Created when the admin area is first opened, not with the app. */
export const adminSession = createSession({ config: ADMIN_SESSION })
connectApi(adminSession, 'admin')

/**
 * There is no "who am I" route for an admin, so the address they signed in with is remembered to
 * show in the header. It is not a secret.
 */
export function rememberAdminEmail(email: string): void {
  try {
    localStorage.setItem(EMAIL_KEY, email)
  } catch {
    // Not remembered; the header shows a plain label.
  }
}

export function adminEmail(): string | null {
  try {
    return localStorage.getItem(EMAIL_KEY)
  } catch {
    return null
  }
}

export function forgetAdminEmail(): void {
  try {
    localStorage.removeItem(EMAIL_KEY)
  } catch {
    // Nothing to forget.
  }
}
