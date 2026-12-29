import type { components } from '@/lib/api/schema'
import { parseEnv } from '@/lib/env'

export type PageMeta = components['schemas']['PageMeta']

export type ApiResult<T> = { data: T; message: string; meta?: PageMeta }

type Query = Record<string, string | number | boolean | null | undefined>

export type RequestOptions = {
  body?: unknown
  query?: Query
  headers?: Record<string, string>
  signal?: AbortSignal
  /** Never refresh the session and replay on a 401. The refresh call itself sets this. */
  noRefresh?: boolean
}

/** What every failed call throws. `status` is 0 when no response arrived. */
export class ApiError extends Error {
  readonly status: number
  readonly errCode: string
  readonly fieldErrors: Record<string, string>

  constructor(init: {
    status: number
    errCode: string
    message: string
    fieldErrors?: Record<string, string>
  }) {
    super(init.message)
    this.name = 'ApiError'
    this.status = init.status
    this.errCode = init.errCode
    this.fieldErrors = init.fieldErrors ?? {}
  }
}

/** The app has two separate sessions: the person's, and the admin's (`/admin/...` routes). */
export type SessionKind = 'user' | 'admin'

function kindOf(path: string): SessionKind {
  return path.startsWith('/admin') ? 'admin' : 'user'
}

const tokenProviders: Record<SessionKind, () => string | null> = {
  user: () => null,
  admin: () => null,
}
const refreshHandlers: Record<SessionKind, (() => Promise<unknown>) | null> = {
  user: null,
  admin: null,
}
const signOutHandlers: Record<SessionKind, (() => void) | null> = { user: null, admin: null }

/** The session registers how to read its access token; until then no header is sent. */
export function setTokenProvider(provider: () => string | null, kind: SessionKind = 'user'): void {
  tokenProviders[kind] = provider
}

/** The session registers how to refresh; a request that fails with an expired token replays once. */
export function setRefreshHandler(
  handler: (() => Promise<unknown>) | null,
  kind: SessionKind = 'user',
): void {
  refreshHandlers[kind] = handler
}

/** Called when a replayed request is still refused: the session is no good. */
export function setSignOutHandler(handler: (() => void) | null, kind: SessionKind = 'user'): void {
  signOutHandlers[kind] = handler
}

/** 401 codes that mean the access token, not the caller's input, was the problem. */
const TOKEN_ERRORS = new Set(['invalid_token', 'access_token_required'])

function isTokenError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401 && TOKEN_ERRORS.has(error.errCode)
}

function baseUrl(): string {
  const result = parseEnv(import.meta.env)
  if (!result.ok)
    throw new ApiError({ status: 0, errCode: 'bad_response', message: result.message })
  return `${result.env.VITE_API_URL}/api/v1`
}

/** Full URL of a backend route, for the few things the browser must visit rather than fetch. */
export function backendUrl(path: string): string {
  return `${baseUrl()}${path}`
}

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null) params.set(key, String(value))
  }
  const search = params.toString()
  return `${baseUrl()}${path}${search ? `?${search}` : ''}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Checked by name: `DOMException` differs between the browser, Node and jsdom. */
function isAbort(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true
  return isRecord(error) && error.name === 'AbortError'
}

/** The backend builds field messages from pydantic, which prefixes some with this. */
const VALIDATION_PREFIX = /^Value error,\s*/

function stringRecord(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value)
      .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
      .map(([field, message]) => [field, message.replace(VALIDATION_PREFIX, '')]),
  )
}

async function request<T>(
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  try {
    return await send<T>(method, path, options)
  } catch (error) {
    if (options.noRefresh || !refreshHandlers[kindOf(path)] || !isTokenError(error)) throw error
  }
  // The access token was refused: refresh once (shared with any other request that failed
  // the same way), then replay once. A second refusal means the session is no good.
  await refreshHandlers[kindOf(path)]?.()
  try {
    return await send<T>(method, path, options)
  } catch (error) {
    if (isTokenError(error)) signOutHandlers[kindOf(path)]?.()
    throw error
  }
}

async function send<T>(
  method: string,
  path: string,
  options: RequestOptions,
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers }
  const token = tokenProviders[kindOf(path)]()
  if (token && !Object.keys(headers).some((name) => name.toLowerCase() === 'authorization')) {
    headers.Authorization = `Bearer ${token}`
  }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
  } catch (error) {
    if (isAbort(error, options.signal)) throw error
    throw new ApiError({
      status: 0,
      errCode: 'network_error',
      message: 'Could not reach the server',
    })
  }

  // The backend answers a delete with 204 and no body.
  if (response.status === 204) return { data: undefined as T, message: '' }

  let body: unknown
  try {
    body = await response.json()
  } catch (error) {
    if (isAbort(error, options.signal)) throw error
    body = undefined
  }

  if (isRecord(body) && body.status === 'success' && response.ok) {
    return {
      data: body.data as T,
      message: String(body.message ?? ''),
      meta: body.meta as PageMeta | undefined,
    }
  }
  if (isRecord(body) && body.status === 'failure') {
    throw new ApiError({
      status: response.status,
      errCode: typeof body.err_code === 'string' ? body.err_code : 'bad_response',
      message: typeof body.message === 'string' ? body.message : '',
      fieldErrors: stringRecord(body.errors),
    })
  }
  throw new ApiError({
    status: response.status,
    errCode: 'bad_response',
    message: 'The server sent an unexpected response',
  })
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, options),
  post: <T>(path: string, options?: RequestOptions) => request<T>('POST', path, options),
  put: <T>(path: string, options?: RequestOptions) => request<T>('PUT', path, options),
  patch: <T>(path: string, options?: RequestOptions) => request<T>('PATCH', path, options),
  delete: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, options),
}
