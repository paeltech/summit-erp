import { useStore } from '../../domain/store'
import { toSessionUser } from '../../utils/session-payload'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event)
  if (!body?.email || !body?.password) {
    throw createError({ statusCode: 400, statusMessage: 'Email and password required' })
  }
  const user = useStore().users.find((u) => u.email === body.email && u.password === body.password)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
  }
  setCookie(event, 'summit_session', user.id, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  return { user: toSessionUser(user) }
})
