import { listEmployeesForCaller } from '../../domain/hr'
import { useStore } from '../../domain/store'
import { assertCan, can } from '../../domain/permissions'
import { requireUser } from '../../utils/session'
import {
  facilityInScope,
  matchesSearch,
  matchesStatus,
  inRange,
  parseDashboardFilters,
} from '../../domain/filters'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (!can(user.role, 'workforce.write') && !can(user.role, 'hr.read')) {
    assertCan(user.role, 'workforce.write')
  }
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)

  if (!facilityInScope(store, filters.facilityId)) {
    return { filters, kpis: [], employees: [], exceptions: [] }
  }

  const employees = store.employees
    .filter((e) => filters.department === 'all' || e.department === filters.department)
    .filter((e) => matchesSearch([e.name, e.department, e.shift, e.id], filters.q))

  const employeeIds = new Set(employees.map((e) => e.id))
  const exceptions = store.attendanceExceptions
    .filter((ex) => employeeIds.has(ex.employeeId) || filters.department === 'all')
    .filter((ex) => matchesStatus(ex.status, filters.status))
    .filter((ex) => matchesSearch([ex.issue, ex.employeeId, ex.id], filters.q))
    .filter((ex) => inRange(ex.date, filters.range))

  return {
    filters,
    kpis: [
      { label: 'Employees', value: employees.length },
      { label: 'Attendance exceptions', value: exceptions.length },
      { label: 'Pending exceptions', value: exceptions.filter((e) => e.status === 'Pending').length },
      { label: 'Shifts tracked', value: new Set(employees.map((e) => e.shift)).size },
    ],
    employees: listEmployeesForCaller({ ...store, employees }, user),
    exceptions: exceptions.map((ex) => ({
      ...ex,
      employee: store.employees.find((e) => e.id === ex.employeeId)?.name || ex.employeeId,
    })),
  }
})
