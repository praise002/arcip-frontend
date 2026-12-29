import { beforeEach, describe, expect, it } from 'vitest'
import { saveReturnPath, takeReturnPath } from '@/features/auth/returnPath'

beforeEach(() => sessionStorage.clear())

describe('return path (R-AUT-11)', () => {
  it('remembers a same-site path once', () => {
    saveReturnPath('/reports/7?tab=2')
    expect(takeReturnPath()).toBe('/reports/7?tab=2')
    expect(takeReturnPath()).toBe('/')
  })

  it('goes home when nothing was saved', () => {
    expect(takeReturnPath()).toBe('/')
  })

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)'])(
    'never saves %s',
    (value) => {
      saveReturnPath(value)
      expect(takeReturnPath()).toBe('/')
      expect(sessionStorage.length).toBe(0)
    },
  )

  it('checks again on the way out, in case the stored value was changed', () => {
    sessionStorage.setItem('arcip.next', 'https://evil.example')
    expect(takeReturnPath()).toBe('/')
    expect(sessionStorage.length).toBe(0)
  })

  it('saving nothing clears an older value', () => {
    saveReturnPath('/reports/7')
    saveReturnPath(null)
    expect(takeReturnPath()).toBe('/')
  })
})
