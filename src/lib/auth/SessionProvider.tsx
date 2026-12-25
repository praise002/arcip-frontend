import { useEffect, type ReactNode } from 'react'
import { SessionContext } from './context'
import type { Session } from './session'

/** Provides the session and, once, checks a stored refresh token (R-AUT-5). */
export function SessionProvider({ session, children }: { session: Session; children: ReactNode }) {
  useEffect(() => {
    // Only a start-up with a stored token needs checking. Running twice (strict mode) is safe:
    // a second call joins the refresh already in flight.
    if (session.getSnapshot().status === 'restoring') void session.restore()
  }, [session])
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>
}
