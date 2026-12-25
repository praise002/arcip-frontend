import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api/client'
import { errorMessage, GENERIC_ERROR, KNOWN_ERROR_CODES } from '@/lib/api/errors'

const error = (errCode: string, message = '') => new ApiError({ status: 400, errCode, message })

describe('errorMessage', () => {
  it('gives the written text for every code the backend defines for sign-in and limits', () => {
    expect([...KNOWN_ERROR_CODES].sort()).toEqual(
      [
        'access_token_required',
        'account_not_verified',
        'bad_response',
        'forbidden',
        'google_auth_failed',
        'invalid_current_password',
        'invalid_email_or_password',
        'invalid_login_code',
        'invalid_otp',
        'invalid_token',
        'network_error',
        'rate_limit_exceeded',
        'refresh_token_required',
        'unauthorized',
        'user_already_exists',
        'validation_error',
      ].sort(),
    )
    for (const code of KNOWN_ERROR_CODES) {
      const text = errorMessage(error(code, 'SERVER TEXT'))
      expect(text).not.toBe('SERVER TEXT')
      expect(text).not.toBe(GENERIC_ERROR)
    }
  })

  it('uses the specific text for a known code, whatever the server said', () => {
    expect(errorMessage(error('invalid_email_or_password', 'raw'))).toBe('Wrong email or password.')
    expect(errorMessage(error('rate_limit_exceeded'))).toBe(
      'Too many attempts. Try again in a minute.',
    )
  })

  it('falls back to the server message for an unknown code', () => {
    expect(errorMessage(error('competitor_limit_reached', 'You have reached your limit'))).toBe(
      'You have reached your limit',
    )
  })

  it('falls back to the generic text when there is neither', () => {
    expect(errorMessage(error('something_new', ''))).toBe(GENERIC_ERROR)
    expect(errorMessage(new Error('boom'))).toBe(GENERIC_ERROR)
    expect(errorMessage('boom')).toBe(GENERIC_ERROR)
  })
})
