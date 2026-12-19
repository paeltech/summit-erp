import { enrichDayCloseSessionLabels, isSupervisor } from '../../domain/day-close'
import { useStore } from '../../domain/store'
import { requireDayCloseAccess } from '../../utils/day-close-gate'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  if (!isSupervisor(user)) throw createError({ statusCode: 403, statusMessage: 'Supervisor review required' })
  const store = useStore()
  const sessions = (store.dayCloseSessions || [])
    .filter((row) => row.status === 'submitted')
    .map((row) => enrichDayCloseSessionLabels(store, row))
  const incomplete = (store.dayCloseSessions || [])
    .filter((row) => ['open', 'in_progress', 'submitted', 'returned'].includes(row.status))
    .map((row) => enrichDayCloseSessionLabels(store, row))
  return { sessions, incomplete }
})
