/**
 * An address safe to put in a link: only http and https, parsed, never `javascript:` or `data:`.
 * Returns null for anything else, so the caller shows plain text instead of a link.
 */
export function safeHref(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}
