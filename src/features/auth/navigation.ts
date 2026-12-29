/**
 * What the verify page is told when it is opened right after a code was sent: where the code
 * went and when, so the resend countdown starts from then (and survives a reload). The password
 * is never part of this, because the browser keeps route state across a reload.
 */
export function verifyEmailState(email: string) {
  return { email, sentAt: Date.now() }
}
