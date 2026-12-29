import { useEffect, type Context, type ReactNode } from 'react'
import { AdminSessionContext, SessionContext } from './context'
import type { Session } from './session'

function Provider({
  session,
  context: Ctx,
  children,
}: {
  session: Session
  context: Context<Session | null>
  children: ReactNode
}) {
  useEffect(() => {
    // Only a start-up with a stored token needs checking. Running twice (strict mode) is safe:
    // a second call joins the refresh already in flight.
    if (session.getSnapshot().status === 'restoring') void session.restore()
  }, [session])
  return <Ctx.Provider value={session}>{children}</Ctx.Provider>
}

/** Provides the session and, once, checks a stored refresh token (R-AUT-5). */
export function SessionProvider({ session, children }: { session: Session; children: ReactNode }) {
  return (
    <Provider session={session} context={SessionContext}>
      {children}
    </Provider>
  )
}

export function AdminSessionProvider({
  session,
  children,
}: {
  session: Session
  children: ReactNode
}) {
  return (
    <Provider session={session} context={AdminSessionContext}>
      {children}
    </Provider>
  )
}
