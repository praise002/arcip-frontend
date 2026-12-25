import { describe, expect, it } from 'vitest'
import { loginPath, safeNext } from '@/lib/auth/redirect'

describe('safeNext (R-AUT-7)', () => {
  it.each([
    ['/', '/'],
    ['/reports/7', '/reports/7'],
    ['/reports/7?tab=2#top', '/reports/7?tab=2#top'],
    ['/a/b%20c', '/a/b%20c'],
  ])('keeps the same-origin path %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected)
  })

  it.each([
    'https://evil.example',
    'http://evil.example/x',
    '//evil.example',
    '///evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    'javascript:alert(1)',
    'evil.example',
    'reports/7',
    '',
  ])('ignores %j and goes home', (input) => {
    expect(safeNext(input)).toBe('/')
  })

  it('goes home when there is no value', () => {
    expect(safeNext(null)).toBe('/')
    expect(safeNext(undefined)).toBe('/')
  })
})

describe('loginPath', () => {
  it('sends the visitor to /login and remembers where they were going', () => {
    expect(loginPath({ pathname: '/reports/7', search: '?tab=2', hash: '' })).toBe(
      '/login?next=%2Freports%2F7%3Ftab%3D2',
    )
  })

  it('adds nothing for the home page', () => {
    expect(loginPath({ pathname: '/', search: '', hash: '' })).toBe('/login')
  })

  it('round-trips through safeNext', () => {
    const where = { pathname: '/reports/7', search: '?tab=2&x=%2F', hash: '#top' }
    const next = new URL(loginPath(where), 'http://x').searchParams.get('next')
    expect(safeNext(next)).toBe('/reports/7?tab=2&x=%2F#top')
  })
})
