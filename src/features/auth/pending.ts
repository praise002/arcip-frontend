/**
 * The email and password chosen at registration, kept only in memory until the verification code
 * is entered. Not in router state, because the browser keeps that across a reload, and never in
 * storage or the URL. A reload empties it, and the verify page then asks for the password again.
 */
type Pending = { email: string; password: string }

let pending: Pending | null = null

export function setPending(value: Pending): void {
  pending = value
}

export function getPending(): Pending | null {
  return pending
}

export function clearPending(): void {
  pending = null
}
