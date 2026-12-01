import { auth } from '../../auth'
import { isDemoMode } from '../../utils/db'

export default defineEventHandler((event) => {
  if (isDemoMode() || !auth) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Better Auth is disabled while DEMO_MODE is true or DATABASE_URL is missing',
    })
  }
  return auth.handler(toWebRequest(event))
})
