import { createServer } from 'node:http'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/handlers'
import { server, takeUnhandled } from '@/test/server'

describe('the mocked API', () => {
  it('answers a request that has a handler', async () => {
    server.use(http.get(apiUrl('/ping'), () => HttpResponse.json({ status: 'success' })))

    const response = await fetch(apiUrl('/ping'))

    expect(await response.json()).toEqual({ status: 'success' })
  })

  it('records a request with no handler, so the test that made it fails', async () => {
    await fetch(apiUrl('/no-handler')).catch(() => undefined)

    const unhandled = takeUnhandled()

    expect(unhandled).toEqual([`GET ${apiUrl('/no-handler')}`])
  })

  it('does not carry a handler from one test to the next', async () => {
    await fetch(apiUrl('/ping')).catch(() => undefined)

    expect(takeUnhandled()).toEqual([`GET ${apiUrl('/ping')}`])
  })

  it('never lets a request with no handler reach a real server', async () => {
    let hits = 0
    const real = createServer((_request, response) => {
      hits += 1
      response.end('real server')
    })
    await new Promise<void>((resolve) => real.listen(0, '127.0.0.1', resolve))
    const { port } = real.address() as { port: number }

    const response = await fetch(`http://127.0.0.1:${port}/x`).catch(() => null)
    real.close()

    expect(hits).toBe(0)
    expect(response?.ok ?? false).toBe(false)
    expect(takeUnhandled()).toHaveLength(1)
  })
})
