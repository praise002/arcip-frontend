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
