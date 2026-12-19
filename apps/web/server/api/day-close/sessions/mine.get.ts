import { employeeForUser, enrichDayCloseSessionLabels } from '../../../domain/day-close'
import { useStore } from '../../../domain/store'
import { requireDayCloseAccess } from '../../../utils/day-close-gate'
import { requireUser } from '../../../utils/session'
import { inRange, parseDashboardFilters } from '../../../domain/filters'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  const store = useStore()
  const employee = employeeForUser(store, user)
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const sessions = (store.dayCloseSessions || [])
    .filter((row) => row.employeeId === employee?.id)
    .filter((row) => inRange(row.openedAt, filters.range) || ['open', 'in_progress', 'returned'].includes(row.status))
    .map((row) => ({ ...enrichDayCloseSessionLabels(store, row), date: row.openedAt }))
  const current = sessions.find((row) => row.status === 'open' || row.status === 'in_progress' || row.status === 'returned') || sessions[0]
  return { sessions, current }
})
