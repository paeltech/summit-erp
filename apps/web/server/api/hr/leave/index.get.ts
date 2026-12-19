import { assertCan } from '../../../domain/permissions'
import { inRange, parseDashboardFilters } from '../../../domain/filters'
import { useStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.read')
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const leave = (useStore().hrLeaveRequests || []).filter((row) => inRange(row.from, filters.range))
  return { leave: leave.map((row) => ({ ...row, date: row.from })) }
})
