import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ConfigError } from '@/components/ConfigError'

describe('ConfigError', () => {
  it('shows what is wrong and how to fix it, not a blank page', () => {
    const html = renderToString(<ConfigError message="VITE_API_URL is required" />)

    expect(html).toContain('VITE_API_URL is required')
    expect(html).toContain('.env')
    expect(html).toContain('role="alert"')
  })
})
