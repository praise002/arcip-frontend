import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')

type Header = { key: string; value: string }
type VercelConfig = {
  rewrites: { source: string; destination: string }[]
  headers: { source: string; headers: Header[] }[]
}
const config = JSON.parse(read('vercel.json')) as VercelConfig

function header(key: string) {
  const all = config.headers.flatMap((rule) => (rule.source === '/(.*)' ? rule.headers : []))
  return all.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value
}

function directive(csp: string, name: string) {
  return csp
    .split(';')
    .map((part) => part.trim().split(/\s+/))
    .find(([first]) => first === name)
    ?.slice(1)
}

describe('vercel.json (R-SCF-12)', () => {
  it('rewrites every path that is not a file to index.html', () => {
    const rewrite = config.rewrites.find((r) => r.destination === '/index.html')
    expect(rewrite).toBeDefined()
    const pattern = new RegExp(`^${rewrite?.source}$`)
    for (const path of ['/login', '/reports/abc', '/admin/users', '/']) {
      expect(pattern.test(path), path).toBe(true)
    }
    for (const path of ['/assets/index-abc.js', '/favicon.svg', '/assets/font.woff2']) {
      expect(pattern.test(path), path).toBe(false)
    }
  })

  it('sets a Content-Security-Policy that allows no inline or remote script', () => {
    const csp = header('Content-Security-Policy')
    expect(csp).toBeDefined()
    expect(directive(csp!, 'default-src')).toEqual(["'self'"])
    expect(directive(csp!, 'script-src')).toEqual(["'self'"])
    expect(directive(csp!, 'frame-ancestors')).toEqual(["'none'"])
    expect(directive(csp!, 'object-src')).toEqual(["'none'"])
    expect(directive(csp!, 'base-uri')).toEqual(["'self'"])
    expect(csp).not.toMatch(/unsafe-eval/)
    expect(directive(csp!, 'script-src')).not.toContain("'unsafe-inline'")
  })

  it('limits connections to this site and the API origin', () => {
    const connect = directive(header('Content-Security-Policy')!, 'connect-src')
    expect(connect?.[0]).toBe("'self'")
    expect(connect?.length).toBeGreaterThan(1)
    expect(connect).not.toContain('*')
    expect(connect).not.toContain('https:')
  })

  it('sets the other security headers', () => {
    expect(header('X-Content-Type-Options')).toBe('nosniff')
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
    expect(header('X-Frame-Options')).toBe('DENY')
  })
})

describe('CI workflow (R-SCF-13)', () => {
  const workflow = read('.github/workflows/ci.yml')

  it('runs on every push and pull request', () => {
    expect(workflow).toMatch(/^on:\s*\n\s+push:/m)
    expect(workflow).toMatch(/^\s+pull_request:/m)
  })

  it('installs with npm ci, then runs each check', () => {
    for (const command of [
      'npm ci',
      'npm run typecheck',
      'npm run lint',
      'npm run format:check',
      'npm test',
      'npm run build',
      'npm run e2e',
    ]) {
      expect(workflow, command).toContain(command)
    }
  })

  it('installs the Playwright browser before the e2e run', () => {
    expect(workflow.indexOf('playwright install')).toBeGreaterThan(-1)
    expect(workflow.indexOf('playwright install')).toBeLessThan(workflow.indexOf('npm run e2e'))
  })

  it('checks that the generated API types are not stale', () => {
    expect(workflow).toContain('node scripts/gen-api.mjs --check')
  })
})
