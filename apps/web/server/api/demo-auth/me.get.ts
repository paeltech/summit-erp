import { getSessionUser } from '../../utils/session'
import { toSessionUser } from '../../utils/session-payload'

export default defineEventHandler(async (event) => {
  const user = await getSessionUser(event)
  if (!user) return { user: null }
  return { user: toSessionUser(user) }
})
