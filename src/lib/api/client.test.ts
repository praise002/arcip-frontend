import { http, HttpResponse, delay } from 'msw'
import { describe, expect, it } from 'vitest'
import { api, ApiError, setTokenProvider } from '@/lib/api/client'
import { apiUrl } from '@/test/handlers'
import { server } from '@/test/server'

const meta = { total: 41, limit: 20, offset: 20 }

async function caught(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error('expected the request to fail')
    },
    (error: unknown) => error,
  )
}

describe('api client: success', () => {
  it('returns data and the message from a success body', async () => {
    server.use(
      http.get(apiUrl('/profile'), () =>
        HttpResponse.json({ status: 'success', message: 'ok', data: { first_name: 'Ada' } }),
      ),
    )

    const result = await api.get<{ first_name: string }>('/profile')

    expect(result.data).toEqual({ first_name: 'Ada' })
    expect(result.message).toBe('ok')
    expect(result.meta).toBeUndefined()
  })

  it('keeps meta on a list response', async () => {
    server.use(
      http.get(apiUrl('/reports'), () =>
        HttpResponse.json({ status: 'success', message: 'ok', data: [{ id: 'a' }], meta }),
      ),
    )

    const result = await api.get<{ id: string }[]>('/reports')

    expect(result.data).toEqual([{ id: 'a' }])
    expect(result.meta).toEqual(meta)
  })

  it('sends a JSON body and drops undefined query values', async () => {
    let seen: { url: string; body: unknown; type: string | null } | undefined
    server.use(
      http.post(apiUrl('/competitors'), async ({ request }) => {
        seen = {
          url: request.url,
          body: await request.json(),
          type: request.headers.get('content-type'),
        }
        return HttpResponse.json({ status: 'success', message: 'created', data: null })
      }),
    )

    await api.post('/competitors', {
      body: { name: 'Acme' },
      query: { limit: 20, q: undefined, offset: 0 },
    })

    expect(seen?.body).toEqual({ name: 'Acme' })
    expect(seen?.type).toContain('application/json')
    expect(new URL(seen?.url ?? '').search).toBe('?limit=20&offset=0')
  })

  it('adds the bearer token from the provider, unless the caller sets its own', async () => {
    const seen: (string | null)[] = []
    server.use(
      http.get(apiUrl('/profile'), ({ request }) => {
        seen.push(request.headers.get('authorization'))
        return HttpResponse.json({ status: 'success', message: 'ok', data: null })
      }),
    )
    setTokenProvider(() => 'access-1')

    try {
      await api.get('/profile')
      await api.get('/profile', { headers: { Authorization: 'Bearer refresh-1' } })
    } finally {
      setTokenProvider(() => null)
    }
    await api.get('/profile')

    expect(seen).toEqual(['Bearer access-1', 'Bearer refresh-1', null])
  })
})

describe('api client: no content', () => {
  it('resolves a 204 with an empty body, as the backend answers a delete', async () => {
    server.use(
      http.delete(apiUrl('/competitors/abc'), () => new HttpResponse(null, { status: 204 })),
    )

    const result = await api.delete('/competitors/abc')

    expect(result.data).toBeUndefined()
  })
})

describe('api client: failure', () => {
  it('throws an ApiError with the status, code and message of a failure body', async () => {
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json(
          {
            status: 'failure',
            message: 'Wrong email or password',
            err_code: 'invalid_email_or_password',
          },
          { status: 401 },
        ),
      ),
    )

    const error = await caught(api.post('/auth/login', { body: {} }))

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 401,
      errCode: 'invalid_email_or_password',
      message: 'Wrong email or password',
      fieldErrors: {},
    })
  })

  it('puts the errors of a 422 into fieldErrors', async () => {
    const errors = { password: 'String should have at least 8 characters' }
    server.use(
      http.post(apiUrl('/auth/register'), () =>
        HttpResponse.json(
          { status: 'failure', message: 'Validation error', err_code: 'validation_error', errors },
          { status: 422 },
        ),
      ),
    )

    const error = await caught(api.post('/auth/register', { body: {} }))

    expect(error).toMatchObject({ status: 422, errCode: 'validation_error', fieldErrors: errors })
  })

  it('reports a network failure as network_error', async () => {
    server.use(http.get(apiUrl('/profile'), () => HttpResponse.error()))

    const error = await caught(api.get('/profile'))

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 0, errCode: 'network_error' })
  })

  it('reports a non-JSON 502 as bad_response', async () => {
    server.use(
      http.get(
        apiUrl('/profile'),
        () =>
          new HttpResponse('<html>Bad gateway</html>', {
            status: 502,
            headers: { 'Content-Type': 'text/html' },
          }),
      ),
    )

    const error = await caught(api.get('/profile'))

    expect(error).toMatchObject({ status: 502, errCode: 'bad_response' })
  })

  it('reports a 200 that is not a success body as bad_response', async () => {
    server.use(http.get(apiUrl('/profile'), () => HttpResponse.json({ hello: 'world' })))

    expect(await caught(api.get('/profile'))).toMatchObject({ errCode: 'bad_response' })
  })

  it('rejects with the abort error, not an ApiError, when the caller aborts', async () => {
    server.use(
      http.get(apiUrl('/reports'), async () => {
        await delay(200)
        return HttpResponse.json({ status: 'success', message: 'ok', data: [] })
      }),
    )
    const controller = new AbortController()

    const pending = caught(api.get('/reports', { signal: controller.signal }))
    controller.abort()
    const error = await pending

    expect(error).not.toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ name: 'AbortError' })
  })
})

describe('api client: field messages', () => {
  it('drops the validation library prefix from a field message', async () => {
    server.use(
      http.post(apiUrl('/auth/register'), () =>
        HttpResponse.json(
          {
            status: 'failure',
            message: 'Validation error',
            err_code: 'validation_error',
            errors: {
              password: 'Value error, Password is too easy to guess. Choose a stronger one',
              first_name: 'String should have at least 1 character',
            },
          },
          { status: 422 },
        ),
      ),
    )

    const error = await caught(api.post('/auth/register', { body: {} }))

    expect(error).toMatchObject({
      fieldErrors: {
        password: 'Password is too easy to guess. Choose a stronger one',
        first_name: 'String should have at least 1 character',
      },
    })
  })
})
