import { createBetterAuth } from '../../auth'
import { isDemoMode } from '../../utils/db'
import { rememberSessionUserFromAuthResponse } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const auth = createBetterAuth()
  if (isDemoMode() || !auth) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Better Auth is disabled while DEMO_MODE is true or DATABASE_URL is missing',
    })
  }
  const response = await auth.handler(toWebRequest(event))
  await rememberSessionUserFromAuthResponse(event, response)
  return response
})
