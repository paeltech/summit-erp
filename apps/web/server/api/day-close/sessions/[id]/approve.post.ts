import { approveDayCloseSession, isSupervisor } from '../../../../domain/day-close'
import { withStoreMutation } from '../../../../domain/store'
import { requireDayCloseAccess } from '../../../../utils/day-close-gate'
import { requireUser } from '../../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  if (!isSupervisor(user)) throw createError({ statusCode: 403, statusMessage: 'Supervisor approval required' })
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Session id is required' })
  try {
    return await withStoreMutation((store) => ({ session: approveDayCloseSession(store, user, id) }))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not approve session'
    throw createError({ statusCode: /supervisor|self/i.test(message) ? 403 : 400, statusMessage: message })
  }
})
