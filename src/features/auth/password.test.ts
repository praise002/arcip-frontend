import { describe, expect, it } from 'vitest'
import { passwordRules, passwordValid } from '@/features/auth/password'

const met = (value: string) =>
  Object.fromEntries(passwordRules(value).map((rule) => [rule.id, rule.met]))

describe('passwordRules (R-AUT-8)', () => {
  it('starts with nothing met', () => {
    expect(Object.values(met('')).every((value) => !value)).toBe(true)
  })

  it('tracks each rule the server enforces', () => {
    expect(met('abc')).toMatchObject({ length: false, lower: true, upper: false })
    expect(met('Abcdefg1!')).toEqual({
      length: true,
      upper: true,
      lower: true,
      digit: true,
      symbol: true,
    })
  })

  it('counts a space as no symbol, as the server does', () => {
    expect(met('Abcdefg1 ').symbol).toBe(false)
  })

  it('rejects more than 64 characters', () => {
    expect(met(`Aa1!${'x'.repeat(61)}`).length).toBe(false)
    expect(met(`Aa1!${'x'.repeat(60)}`).length).toBe(true)
  })

  it('is valid only when every rule is met', () => {
    expect(passwordValid('Abcdefg1!')).toBe(true)
    expect(passwordValid('abcdefg1!')).toBe(false)
    expect(passwordValid('Abcdefgh!')).toBe(false)
    expect(passwordValid('Abcdef1!')).toBe(true)
    expect(passwordValid('Abcde1!')).toBe(false)
  })
})
