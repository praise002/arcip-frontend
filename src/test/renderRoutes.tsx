import { act } from '@testing-library/react'
import { createMemoryRouter, type InitialEntry, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach } from 'vitest'
import { setRefreshHandler, setSignOutHandler, setTokenProvider } from '@/lib/api/client'
import { connectApi, createSession, REFRESH_KEY, type Session } from '@/lib/auth/session'
import { SessionProvider } from '@/lib/auth/SessionProvider'
import { appRoutes } from '@/router'
import { renderWithProviders } from '@/test/render'

const created: Session[] = []
afterEach(() => {
  for (const session of created.splice(0)) session.dispose()
  setTokenProvider(() => null)
  setRefreshHandler(null)
  setSignOutHandler(null)
})

/** A session for one test. Nothing stored means signed out; pass tokens to start signed in. */
export function testSession(tokens?: { access: string; refresh: string }): Session {
  localStorage.clear()
  const session = createSession()
  created.push(session)
  if (tokens) act(() => session.signIn(tokens))
  return session
}

/** A session as it is after a page reload: a refresh token is stored but not yet checked. */
export function storedSession(refresh = 'refresh-0'): Session {
  localStorage.clear()
  localStorage.setItem(REFRESH_KEY, refresh)
  const session = createSession()
  created.push(session)
  return session
}

export const SIGNED_IN = { access: 'access-0', refresh: 'refresh-0' }

type Options = {
  session?: Session
  /** Pages with no guard, such as a page that throws. */
  extra?: RouteObject[]
  /** Pages behind sign-in. */
  protectedExtra?: RouteObject[]
}

/** Renders the whole route table at `path` with the given session. */
export function renderRoutes(path: string | InitialEntry, options: Options = {}) {
  const session = options.session ?? testSession()
  connectApi(session)
  const router = createMemoryRouter(appRoutes(options.extra, options.protectedExtra), {
    initialEntries: [path],
  })
  const rendered = renderWithProviders(
    <SessionProvider session={session}>
      <RouterProvider router={router} />
    </SessionProvider>,
  )
  return { ...rendered, router, session }
}
