import { assertCan } from '../../../domain/permissions'
import { inRange, parseDashboardFilters } from '../../../domain/filters'
import { useStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  return {
    attendance: (store.hrAttendance || []).filter((row) => inRange(row.date, filters.range)),
    exceptions: store.attendanceExceptions.filter((row) => inRange(row.date, filters.range)),
  }
})
