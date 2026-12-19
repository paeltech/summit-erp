import type { User } from '../domain/types'

const SESSION_CACHE_TTL_MS = 60_000

type CacheEntry = { user: User; expiresAt: number }

const g = globalThis as typeof globalThis & {
  __summitSessionUserCache?: Map<string, CacheEntry>
}

function cache() {
  if (!g.__summitSessionUserCache) g.__summitSessionUserCache = new Map()
  return g.__summitSessionUserCache
}

export function readCachedSessionUser(token: string | undefined | null): User | null {
  if (!token) return null
  const entry = cache().get(token)
  if (!entry) return null
  if (entry.expiresAt <= Date.now()) {
    cache().delete(token)
    return null
  }
  return entry.user
}

export function writeCachedSessionUser(token: string | undefined | null, user: User) {
  if (!token) return
  cache().set(token, { user, expiresAt: Date.now() + SESSION_CACHE_TTL_MS })
}

export function clearCachedSessionUser(token?: string | null) {
  if (!token) {
    cache().clear()
    return
  }
  cache().delete(token)
}

export function sessionTokenFromCookieHeader(cookieHeader: string | undefined | null) {
  if (!cookieHeader) return ''
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim()
    const eq = trimmed.indexOf('=')
    if (eq < 1) continue
    const name = trimmed.slice(0, eq)
    if (name === 'better-auth.session_token' || name === '__Secure-better-auth.session_token') {
      return decodeURIComponent(trimmed.slice(eq + 1))
    }
  }
  return ''
}

export function sessionTokenFromSetCookie(setCookie: string[] | string | undefined | null) {
  const rows = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : []
  for (const row of rows) {
    const first = row.split(';')[0] || ''
    const eq = first.indexOf('=')
    if (eq < 1) continue
    const name = first.slice(0, eq).trim()
    if (name === 'better-auth.session_token' || name === '__Secure-better-auth.session_token') {
      return decodeURIComponent(first.slice(eq + 1))
    }
  }
  return ''
}
