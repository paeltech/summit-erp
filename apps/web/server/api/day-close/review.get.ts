import { enrichDayCloseSessionLabels, isSupervisor } from '../../domain/day-close'
import { useStore } from '../../domain/store'
import { requireDayCloseAccess } from '../../utils/day-close-gate'
import { requireUser } from '../../utils/session'
import { inRange, parseDashboardFilters } from '../../domain/filters'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  if (!isSupervisor(user)) throw createError({ statusCode: 403, statusMessage: 'Supervisor review required' })
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const inScope = (store.dayCloseSessions || []).filter((row) => inRange(row.openedAt, filters.range))
  const sessions = inScope
    .filter((row) => row.status === 'submitted')
    .map((row) => ({ ...enrichDayCloseSessionLabels(store, row), date: row.openedAt }))
  const incomplete = inScope
    .filter((row) => ['open', 'in_progress', 'submitted', 'returned'].includes(row.status))
    .map((row) => ({ ...enrichDayCloseSessionLabels(store, row), date: row.openedAt }))
  return { sessions, incomplete }
})
