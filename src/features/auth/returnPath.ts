import { safeNext } from '@/lib/auth/redirect'

const KEY = 'arcip.next'

/**
 * Google sign-in leaves the app, so the page the person was going to is kept for the round trip
 * in `sessionStorage` (this tab only). It is a path, not a secret, and it is checked on the way
 * in and again on the way out. Saving `null` forgets an older one.
 */
export function saveReturnPath(next: string | null): void {
  try {
    const path = safeNext(next)
    if (next !== null && path !== '/') sessionStorage.setItem(KEY, path)
    else sessionStorage.removeItem(KEY)
  } catch {
    // Storage is blocked: the person lands on the home page instead.
  }
}

/** The saved path, once. Falls back to the home page. */
export function takeReturnPath(): string {
  try {
    const stored = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    return safeNext(stored)
  } catch {
    return '/'
  }
}
