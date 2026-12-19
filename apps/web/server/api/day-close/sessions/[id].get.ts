import { employeeForUser, enrichDayCloseSessionLabels, isSupervisor } from '../../../domain/day-close'
import { useStore } from '../../../domain/store'
import { requireDayCloseAccess } from '../../../utils/day-close-gate'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  const id = getRouterParam(event, 'id')
  const store = useStore()
  const session = (store.dayCloseSessions || []).find((row) => row.id === id)
  if (!session) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
  const employee = employeeForUser(store, user)
  if (!isSupervisor(user) && employee?.id !== session.employeeId) {
    throw createError({ statusCode: 403, statusMessage: 'Permission denied' })
  }
  return { session: enrichDayCloseSessionLabels(store, session) }
})
