import { connectApi, createSession } from './session'

export { REFRESH_KEY } from './session'
export type { SessionStatus, Tokens } from './session'

/** The one session for this tab. */
export const session = createSession()
connectApi(session)
