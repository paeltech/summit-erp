import { employeeForUser, enrichDayCloseSessionLabels } from '../../../domain/day-close'
import { useStore } from '../../../domain/store'
import { requireDayCloseAccess } from '../../../utils/day-close-gate'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  const store = useStore()
  const employee = employeeForUser(store, user)
  const sessions = (store.dayCloseSessions || [])
    .filter((row) => row.employeeId === employee?.id)
    .map((row) => enrichDayCloseSessionLabels(store, row))
  const current = sessions.find((row) => row.status === 'open' || row.status === 'in_progress' || row.status === 'returned') || sessions[0]
  return { sessions, current }
})
