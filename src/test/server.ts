import type { UnhandledFrameHandle } from 'msw'
import { setupServer } from 'msw/node'
import { handlers } from '@/test/handlers'

export const server = setupServer(...handlers)

const unhandled: string[] = []

/** Called by MSW for a request with no handler: record it, then fail the request. */
export const onUnhandledFrame: UnhandledFrameHandle = ({ frame, defaults }) => {
  const data = frame.data as { request?: Request }
  const request = data.request
  unhandled.push(request ? `${request.method} ${request.url}` : 'unknown request')
  defaults.error()
  // `defaults.error()` only prints; without this the request goes to the real network.
  frame.errorWith(new TypeError('No mock handler for this request'))
}

/** Requests made with no handler since the last call. Clears the list. */
export function takeUnhandled(): string[] {
  return unhandled.splice(0)
}
