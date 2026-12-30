import { describe, expect, it } from 'vitest'
import { parseEnv } from '@/lib/env'

describe('parseEnv', () => {
  it('names the missing setting when VITE_API_URL is absent', () => {
    const result = parseEnv({})

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toContain('VITE_API_URL')
  })

  it('refuses a value that is not a URL', () => {
    const result = parseEnv({ VITE_API_URL: 'not a url' })

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toContain('VITE_API_URL')
  })

  it('refuses a URL that is not http or https', () => {
    expect(parseEnv({ VITE_API_URL: 'ftp://example.com' }).ok).toBe(false)
  })

  it('drops trailing slashes', () => {
    const result = parseEnv({ VITE_API_URL: 'http://localhost:8020//' })

    expect(result).toEqual({ ok: true, env: { VITE_API_URL: 'http://localhost:8020' } })
  })
})

describe('VITE_SENTRY_DSN', () => {
  it('is optional, and empty means off', () => {
    const base = { VITE_API_URL: 'http://localhost:8020' }
    expect(parseEnv(base)).toMatchObject({ ok: true })
    expect(parseEnv({ ...base, VITE_SENTRY_DSN: '' })).toMatchObject({
      ok: true,
      env: { VITE_SENTRY_DSN: undefined },
    })
  })

  it('must be a URL when set', () => {
    const result = parseEnv({ VITE_API_URL: 'http://localhost:8020', VITE_SENTRY_DSN: 'nope' })
    expect(result).toMatchObject({ ok: false })
  })
})
