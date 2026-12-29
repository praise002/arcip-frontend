import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Session, SessionStatus, SignInTokens } from './session'

export const SessionContext = createContext<Session | null>(null)
/** The admin's own session: a different account, with its own tokens. */
export const AdminSessionContext = createContext<Session | null>(null)

export type UseSession = {
  status: SessionStatus
  /** True once after a sign-in that ended a pending account deletion. */
  restored: boolean
  explicit: boolean
  notice: string | null
  signIn: (tokens: SignInTokens) => void
  signOut: (options?: { explicit?: boolean; notice?: string }) => void
  logout: () => Promise<void>
  logoutAll: () => Promise<void>
  dismissRestored: () => void
  /** Check the stored refresh token again, for the "server unreachable" retry. */
  restore: () => Promise<void>
}

function useBound(session: Session | null, name: string): UseSession {
  if (!session) throw new Error(`${name} must be used inside its provider`)
  const { status, restored, explicit, notice } = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
  )
  return {
    status,
    restored,
    explicit,
    notice,
    signIn: session.signIn,
    signOut: session.signOut,
    logout: session.logout,
    logoutAll: session.logoutAll,
    dismissRestored: session.dismissRestored,
    restore: session.restore,
  }
}

/** The signed-in person's session: its status and the actions on it. */
export function useSession(): UseSession {
  return useBound(useContext(SessionContext), 'useSession')
}

/** The admin session. Only available inside the admin area. */
export function useAdminSession(): UseSession {
  return useBound(useContext(AdminSessionContext), 'useAdminSession')
}
