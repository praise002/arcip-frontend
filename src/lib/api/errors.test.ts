import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api/client'
import { errorMessage, GENERIC_ERROR, KNOWN_ERROR_CODES } from '@/lib/api/errors'

const error = (errCode: string, message = '') => new ApiError({ status: 400, errCode, message })

describe('errorMessage', () => {
  it('gives the written text for every code the app handles', () => {
    expect([...KNOWN_ERROR_CODES].sort()).toEqual(
      [
        'access_token_required',
        'account_not_verified',
        'bad_response',
        'competitor_already_exists',
        'competitor_limit_reached',
        'competitor_not_ready',
        'discovery_in_progress',
        'feedback_already_exists',
        'not_found',
        'product_already_exists',
        'product_has_competitors',
        'product_limit_reached',
        'report_not_resendable',
        'site_forbids_discovery',
        'source_discovery_failed',
        'unsafe_url',
        'weekday_not_allowed',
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
    expect(errorMessage(error('plan_exploded', 'You have reached your limit'))).toBe(
      'You have reached your limit',
    )
  })

  it('falls back to the generic text when there is neither', () => {
    expect(errorMessage(error('something_new', ''))).toBe(GENERIC_ERROR)
    expect(errorMessage(new Error('boom'))).toBe(GENERIC_ERROR)
    expect(errorMessage('boom')).toBe(GENERIC_ERROR)
  })
})
