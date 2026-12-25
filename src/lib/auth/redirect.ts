const PLACEHOLDER_ORIGIN = 'http://placeholder.invalid'

function hasControlCharacter(value: string): boolean {
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code <= 0x1f || code === 0x7f) return true
  }
  return false
}

/**
 * Where to go after signing in. Only a path on this site is accepted: an absolute URL, a
 * protocol-relative `//host` or `/\host` (browsers treat both as another site) and anything
 * with control characters all fall back to the home page.
 */
export function safeNext(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/'
  if (hasControlCharacter(raw)) return '/'
  try {
    const url = new URL(raw, PLACEHOLDER_ORIGIN)
    if (url.origin !== PLACEHOLDER_ORIGIN) return '/'
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return '/'
  }
}

type Where = { pathname: string; search: string; hash: string }

/** The sign-in page, remembering where the visitor was going. */
export function loginPath(from: Where): string {
  const target = `${from.pathname}${from.search}${from.hash}`
  return target === '/' ? '/login' : `/login?next=${encodeURIComponent(target)}`
}
