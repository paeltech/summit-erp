import { ensureStore, useStore } from '../domain/store'
import type { Role, User } from '../domain/types'
import { createBetterAuth } from '../auth'
import { isDemoMode } from './db'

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

export async function getSessionUser(event: Parameters<typeof getCookie>[0]): Promise<User | null> {
  await ensureStore()
  if (isDemoMode()) {
    const userId = getCookie(event, 'summit_session')
    if (!userId) return null
    return useStore().users.find((u) => u.id === userId) || null
  }

  const auth = createBetterAuth()
  if (!auth) return null
  const session = await auth.api.getSession({ headers: event.headers })
  if (!session?.user) return null
  return erpUserFromEmail(session.user.email, session.user.name, session.user.id)
}

export async function requireUser(event: Parameters<typeof getCookie>[0]): Promise<User> {
  const user = await getSessionUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Authentication required' })
  }
  return user
}
