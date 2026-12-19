import { submitDayCloseSession } from '../../../../domain/day-close'
import { withStoreMutation } from '../../../../domain/store'
import { requireDayCloseAccess } from '../../../../utils/day-close-gate'
import { requireUser } from '../../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Session id is required' })
  try {
    return await withStoreMutation((store) => ({ session: submitDayCloseSession(store, user, id) }))
  } catch (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Could not submit session',
    })
  }
})
