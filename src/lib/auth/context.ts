import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Session, SessionStatus, Tokens } from './session'

export const SessionContext = createContext<Session | null>(null)

export type UseSession = {
  status: SessionStatus
  signIn: (tokens: Tokens) => void
  signOut: () => void
  /** Check the stored refresh token again, for the "server unreachable" retry. */
  restore: () => Promise<void>
}

/** The session's status, kept up to date, and the actions on it. */
export function useSession(): UseSession {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession must be used inside <SessionProvider>')
  const { status } = useSyncExternalStore(session.subscribe, session.getSnapshot)
  return {
    status,
    signIn: session.signIn,
    signOut: session.signOut,
    restore: session.restore,
  }
}
