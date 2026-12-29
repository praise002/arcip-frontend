import {
  api,
  ApiError,
  setRefreshHandler,
  setSignOutHandler,
  setTokenProvider,
} from '@/lib/api/client'

/** The only place the refresh token is stored. Nothing else reads or writes it. */
export const REFRESH_KEY = 'arcip.refresh'

/** Where a session keeps its refresh token and which routes it uses. */
export type SessionConfig = {
  kind: 'user' | 'admin'
  storageKey: string
  lockName: string
  refreshPath: string
  logoutPath: string
  logoutAllPath: string
}

export const USER_SESSION: SessionConfig = {
  kind: 'user',
  storageKey: REFRESH_KEY,
  lockName: 'arcip-refresh',
  refreshPath: '/auth/token/refresh',
  logoutPath: '/auth/logout',
  logoutAllPath: '/auth/logout/all',
}

/** The admin is a different account in a different table: its own tokens, refresh and routes. */
export const ADMIN_SESSION: SessionConfig = {
  kind: 'admin',
  storageKey: 'arcip.admin.refresh',
  lockName: 'arcip-admin-refresh',
  refreshPath: '/admin/auth/refresh',
  logoutPath: '/admin/auth/logout',
  logoutAllPath: '/admin/auth/logout-all',
}

export type SessionStatus =
  /** No session. Public pages only. */
  | 'signedOut'
  /** A stored refresh token is being exchanged for an access token. */
  | 'restoring'
  | 'signedIn'
  /** The stored token could not be checked because the server could not be reached. */
  | 'unreachable'

export type Snapshot = {
  readonly status: SessionStatus
  /** True when the last sign-in ended a pending account deletion. Memory only, shown once. */
  readonly restored: boolean
  /** True when the person chose to sign out, so signing back in need not return them here. */
  readonly explicit: boolean
  /** A line for the sign-in page after a deliberate sign-out, such as how to restore an account. */
  readonly notice: string | null
}
export type Tokens = { access: string; refresh: string }
export type SignInTokens = Tokens & { restored?: boolean | undefined }

/** The part of the browser's Web Locks API that the session needs. */
export type Locks = { request<T>(name: string, callback: () => Promise<T>): Promise<T> }

function browserLocks(): Locks | undefined {
  if (typeof navigator === 'undefined' || !('locks' in navigator)) return undefined
  return {
    // `LockManager.request` wraps the callback's result in its own promise type.
    request: async <T>(name: string, callback: () => Promise<T>) =>
      (await navigator.locks.request(name, () => callback())) as T,
  }
}

export type SessionDeps = { locks?: Locks | undefined; config?: SessionConfig }

/**
 * The user's session: the access token lives in memory, the refresh token in `localStorage`.
 * Refresh tokens work once, so refreshing is single-flight in this tab and serialised across
 * tabs with a Web Lock; inside the lock the stored token is read fresh, so a token another
 * tab already rotated is the one used.
 */
export function createSession({ locks = browserLocks(), config = USER_SESSION }: SessionDeps = {}) {
  const key = config.storageKey

  function readRefresh(): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }

  function writeRefresh(token: string): void {
    try {
      localStorage.setItem(key, token)
    } catch {
      // Storage is blocked: the session lasts until the page closes.
    }
  }

  function removeRefresh(): void {
    try {
      localStorage.removeItem(key)
    } catch {
      // Nothing stored, nothing to remove.
    }
  }

  function requestRefresh(refreshToken: string): Promise<Tokens> {
    return api
      .post<Tokens>(config.refreshPath, {
        headers: { Authorization: `Bearer ${refreshToken}` },
        noRefresh: true,
      })
      .then((result) => result.data)
  }

  let accessToken: string | null = null
  let snapshot: Snapshot = {
    status: readRefresh() ? 'restoring' : 'signedOut',
    restored: false,
    explicit: false,
    notice: null,
  }
  let inFlight: Promise<string> | null = null
  const listeners = new Set<() => void>()

  function update(next: Partial<Snapshot>): void {
    const merged = { ...snapshot, ...next }
    if (
      merged.status === snapshot.status &&
      merged.restored === snapshot.restored &&
      merged.explicit === snapshot.explicit &&
      merged.notice === snapshot.notice
    )
      return
    snapshot = merged
    for (const listener of listeners) listener()
  }

  function setStatus(status: SessionStatus): void {
    update({ status })
  }

  function store(tokens: Tokens): void {
    accessToken = tokens.access
    writeRefresh(tokens.refresh)
    setStatus('signedIn')
  }

  function forget(): void {
    accessToken = null
    setStatus('signedOut')
  }

  /** A sign-in the person just did (not a refresh): `restored` is told once, then forgotten. */
  function signIn(tokens: SignInTokens): void {
    accessToken = tokens.access
    writeRefresh(tokens.refresh)
    update({
      status: 'signedIn',
      restored: tokens.restored === true,
      explicit: false,
      notice: null,
    })
  }

  function signOut(options: { explicit?: boolean; notice?: string } = {}): void {
    removeRefresh()
    accessToken = null
    update({
      status: 'signedOut',
      restored: false,
      explicit: options.explicit === true,
      notice: options.notice ?? null,
    })
  }

  /** Ends this session on the server, then here, even if the server cannot be reached. */
  async function logout(): Promise<void> {
    const stored = readRefresh()
    try {
      if (stored) {
        await api.post(config.logoutPath, {
          headers: { Authorization: `Bearer ${stored}` },
          noRefresh: true,
        })
      }
    } catch {
      // Signing out here must not depend on the server answering.
    }
    signOut({ explicit: true })
  }

  /** Ends every session of this account, then this one. */
  async function logoutAll(): Promise<void> {
    try {
      await api.post(config.logoutAllPath)
    } catch {
      // As above.
    }
    signOut({ explicit: true })
  }

  function dismissRestored(): void {
    update({ restored: false })
  }

  async function refreshLocked(): Promise<string> {
    const stored = readRefresh()
    if (!stored) {
      forget()
      throw new ApiError({ status: 401, errCode: 'invalid_token', message: 'Not signed in' })
    }
    try {
      const tokens = await requestRefresh(stored)
      store(tokens)
      return tokens.access
    } catch (error) {
      // Only a refusal ends the session. A network failure or a 5xx may pass.
      if (error instanceof ApiError && error.status === 401) signOut()
      throw error
    }
  }

  function refresh(): Promise<string> {
    inFlight ??= (locks ? locks.request(config.lockName, refreshLocked) : refreshLocked()).finally(
      () => {
        inFlight = null
      },
    )
    return inFlight
  }

  /** Called once at start up. Never rejects: the outcome is the status. */
  async function restore(): Promise<void> {
    if (!readRefresh()) {
      forget()
      return
    }
    setStatus('restoring')
    try {
      await refresh()
    } catch {
      if (snapshot.status !== 'signedOut') setStatus('unreachable')
    }
  }

  function onStorage(event: StorageEvent): void {
    const cleared = (event.key === key || event.key === null) && event.newValue === null
    if (cleared) forget()
  }
  window.addEventListener('storage', onStorage)

  return {
    getSnapshot: (): Snapshot => snapshot,
    getAccessToken: (): string | null => accessToken,
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    signIn,
    signOut,
    logout,
    logoutAll,
    dismissRestored,
    refresh,
    restore,
    dispose(): void {
      window.removeEventListener('storage', onStorage)
      listeners.clear()
    },
  }
}

export type Session = ReturnType<typeof createSession>

/** Point the API client at a session: it sends its token and refreshes through it. */
export function connectApi(session: Session, kind: 'user' | 'admin' = 'user'): void {
  setTokenProvider(() => session.getAccessToken(), kind)
  setRefreshHandler(() => session.refresh(), kind)
  setSignOutHandler(() => session.signOut(), kind)
}
