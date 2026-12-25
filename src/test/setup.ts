import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { onUnhandledFrame, server, takeUnhandled } from '@/test/server'

beforeAll(() => {
  // A request with no handler never reaches the network; it fails, and so does the test.
  server.listen({ onUnhandledFrame })
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
  const left = takeUnhandled()
  if (left.length > 0) {
    throw new Error(
      `No mock handler for: ${left.join(', ')}. Add one with server.use(...) in the test, ` +
        'or to src/test/handlers.ts.',
    )
  }
})

afterAll(() => server.close())
