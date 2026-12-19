import { describe, expect, it, beforeEach } from 'vitest'
import {
  clearCachedSessionUser,
  readCachedSessionUser,
  sessionTokenFromCookieHeader,
  sessionTokenFromSetCookie,
  writeCachedSessionUser,
} from '../server/utils/session-cache'
import type { User } from '../server/domain/types'

const admin: User = {
  id: 'u-admin',
  email: 'admin@summit.local',
  name: 'Amina Mwanga',
  role: 'admin',
  facilityId: 'fac-moshi',
  password: '',
}

describe('session user cache', () => {
  beforeEach(() => {
    clearCachedSessionUser()
  })

  it('returns a cached admin without another lookup', () => {
    writeCachedSessionUser('tok-1', admin)
    expect(readCachedSessionUser('tok-1')?.email).toBe('admin@summit.local')
    expect(readCachedSessionUser('missing')).toBeNull()
  })

  it('reads the Better Auth session token from request and set-cookie headers', () => {
    expect(sessionTokenFromCookieHeader('foo=1; better-auth.session_token=abc.def; bar=2')).toBe('abc.def')
    expect(sessionTokenFromSetCookie(['better-auth.session_token=abc.def; Path=/; HttpOnly'])).toBe('abc.def')
  })
})
