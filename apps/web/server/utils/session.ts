import { ensureStore, useStore } from '../domain/store'
import type { Role, User } from '../domain/types'
import { createBetterAuth } from '../auth'
import { isDemoMode } from './db'
import {
  clearCachedSessionUser,
  readCachedSessionUser,
  sessionTokenFromCookieHeader,
  writeCachedSessionUser,
} from './session-cache'

function erpUserFromEmail(email: string, name: string, id: string): User {
  const store = useStore()
  const seeded = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
  if (seeded) {
    return { ...seeded, id, name: name || seeded.name, password: '' }
  }
  return {
    id,
    email,
    name: name || email,
    role: 'unassigned' as Role,
    facilityId: store.facilities[0]?.id || 'fac-moshi',
    password: '',
  }
}

function requestSessionToken(event: Parameters<typeof getCookie>[0]) {
  return (
    getCookie(event, 'better-auth.session_token') ||
    getCookie(event, '__Secure-better-auth.session_token') ||
    sessionTokenFromCookieHeader(event.headers.get('cookie'))
  )
}

export async function getSessionUser(event: Parameters<typeof getCookie>[0]): Promise<User | null> {
  await ensureStore()
  if (isDemoMode()) {
    const userId = getCookie(event, 'summit_session')
    if (!userId) return null
    return useStore().users.find((u) => u.id === userId) || null
  }

  const token = requestSessionToken(event)
  const cached = readCachedSessionUser(token)
  if (cached) return cached

  const auth = createBetterAuth()
  if (!auth) return null
  const session = await auth.api.getSession({ headers: event.headers })
  if (!session?.user) {
    clearCachedSessionUser(token)
    return null
  }
  const user = erpUserFromEmail(session.user.email, session.user.name, session.user.id)
  writeCachedSessionUser(token, user)
  return user
}

export async function rememberSessionUserFromAuthResponse(
  event: Parameters<typeof getCookie>[0],
  response: Response,
) {
  if (isDemoMode() || !response.ok) return
  const setCookie =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : response.headers.get('set-cookie')
  const token = sessionTokenFromSetCookie(setCookie)
  if (!token) {
    if ((event.path || '').includes('sign-out')) clearCachedSessionUser(requestSessionToken(event))
    return
  }
  await ensureStore()
  try {
    const payload = (await response.clone().json()) as { user?: { id?: string; email?: string; name?: string } }
    if (!payload.user?.email || !payload.user.id) return
    writeCachedSessionUser(token, erpUserFromEmail(payload.user.email, payload.user.name || '', payload.user.id))
  } catch {
    // Sign-in payloads that are not JSON still establish the cookie; the next request will cache.
  }
}

export async function requireUser(event: Parameters<typeof getCookie>[0]): Promise<User> {
  const user = await getSessionUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Authentication required' })
  }
  return user
}
