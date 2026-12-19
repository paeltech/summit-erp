import { can } from './permissions'
import type {
  DayBoundary,
  DayCloseTemplate,
  Employee,
  EmployeePayroll,
  ErpStore,
  HrAttendance,
  HrJob,
  HrLeaveRequest,
  User,
} from './types'
import { newId } from '../utils/posting'

const LEAVE_TRANSITIONS: Record<HrLeaveRequest['status'], Array<'approve' | 'reject' | 'cancel'>> = {
  requested: ['approve', 'reject', 'cancel'],
  approved: [],
  rejected: [],
  cancelled: [],
}

const LEAVE_RESULT: Record<'approve' | 'reject' | 'cancel', HrLeaveRequest['status']> = {
  approve: 'approved',
  reject: 'rejected',
  cancel: 'cancelled',
}

export function canViewPayroll(user: User) {
  return can(user.role, 'hr.payroll.read') || can(user.role, 'admin.*')
}

export function canWriteTemplates(user: User) {
  return can(user.role, 'admin.*') || user.role === 'hr' || user.role === 'production_manager' || can(user.role, 'hr.write')
}

function assertDayBoundary(boundary: DayBoundary | undefined, closesDays?: boolean) {
  if (!closesDays) return
  if (!boundary?.kind || !boundary.timezone) {
    throw new Error('dayBoundary is required for employees who close days')
  }
  if (boundary.kind === 'shift' && !boundary.shiftId) {
    throw new Error('dayBoundary.shiftId is required for shift boundaries')
  }
}

function assertLinkedUser(store: ErpStore, linkedUserId?: string) {
  if (!linkedUserId) return
  if (!store.users.some((user) => user.id === linkedUserId)) {
    throw new Error('Unknown user id')
  }
}

export function createEmployee(
  store: ErpStore,
  input: {
    name: string
    department: string
    shift?: string
    jobId?: string
    linkedUserId?: string
    closesDays?: boolean
    dayBoundary?: DayBoundary
    payroll?: EmployeePayroll
  },
): Employee {
  if (!input.name?.trim()) throw new Error('Name is required')
  assertLinkedUser(store, input.linkedUserId)
  assertDayBoundary(input.dayBoundary, input.closesDays)
  const employee: Employee = {
    id: newId('EMP'),
    name: input.name.trim(),
    department: input.department,
    shift: input.shift || '',
    jobId: input.jobId,
    linkedUserId: input.linkedUserId,
    attendanceOnly: !input.linkedUserId,
    closesDays: Boolean(input.closesDays),
    dayBoundary: input.dayBoundary,
    payroll: input.payroll,
  }
  store.employees.push(employee)
  return employee
}

export function updateEmployee(
  store: ErpStore,
  id: string,
  patch: Partial<Pick<Employee, 'name' | 'department' | 'shift' | 'jobId' | 'linkedUserId' | 'closesDays' | 'dayBoundary' | 'payroll'>>,
) {
  const employee = store.employees.find((row) => row.id === id)
  if (!employee) throw new Error('Employee not found')
  if (patch.linkedUserId !== undefined) assertLinkedUser(store, patch.linkedUserId || undefined)
  const nextCloses = patch.closesDays ?? employee.closesDays
  const nextBoundary = patch.dayBoundary ?? employee.dayBoundary
  assertDayBoundary(nextBoundary, nextCloses)
  Object.assign(employee, patch)
  employee.attendanceOnly = !employee.linkedUserId
  return employee
}

export function createJob(
  store: ErpStore,
  input: { title: string; defaultRoleId: string; dayCloseTemplateId: string },
): HrJob {
  if (!input.title?.trim()) throw new Error('Job title is required')
  if (!store.roles.some((role) => role.id === input.defaultRoleId)) throw new Error('Unknown defaultRoleId')
  if (!store.dayCloseTemplates.some((template) => template.id === input.dayCloseTemplateId)) {
    throw new Error('Unknown dayCloseTemplateId')
  }
  const job: HrJob = {
    id: newId('JOB'),
    title: input.title.trim(),
    defaultRoleId: input.defaultRoleId,
    dayCloseTemplateId: input.dayCloseTemplateId,
  }
  store.hrJobs.push(job)
  return job
}

export function requestLeave(
  store: ErpStore,
  input: { employeeId: string; from: string; to: string; reason: string },
): HrLeaveRequest {
  if (!store.employees.some((employee) => employee.id === input.employeeId)) {
    throw new Error('Employee not found')
  }
  const leave: HrLeaveRequest = {
    id: newId('LV'),
    employeeId: input.employeeId,
    from: input.from,
    to: input.to,
    reason: input.reason,
    status: 'requested',
  }
  store.hrLeaveRequests.push(leave)
  return leave
}

export function transitionLeave(store: ErpStore, id: string, action: 'approve' | 'reject' | 'cancel') {
  const leave = store.hrLeaveRequests.find((row) => row.id === id)
  if (!leave) throw new Error('Leave request not found')
  if (!LEAVE_TRANSITIONS[leave.status].includes(action)) {
    throw new Error(`Illegal leave transition: ${leave.status} → ${action}`)
  }
  leave.status = LEAVE_RESULT[action]
  return leave
}

export function recordAttendance(
  store: ErpStore,
  input: { employeeId: string; date: string; kind: 'punch' | 'roster'; clockIn?: string; clockOut?: string; shift?: string },
): HrAttendance {
  if (!store.employees.some((employee) => employee.id === input.employeeId)) {
    throw new Error('Employee not found')
  }
  const row: HrAttendance = {
    id: newId('ATT'),
    employeeId: input.employeeId,
    date: input.date,
    kind: input.kind,
    clockIn: input.clockIn,
    clockOut: input.clockOut,
    shift: input.shift,
  }
  store.hrAttendance.push(row)
  return row
}

export function redactEmployee(employee: Employee, includePayroll: boolean) {
  const { payroll, ...rest } = employee
  return includePayroll ? { ...rest, payroll } : rest
}

export function listEmployeesForCaller(store: ErpStore, user: User) {
  const includePayroll = canViewPayroll(user)
  return store.employees.map((employee) => redactEmployee(employee, includePayroll))
}

export function payrollForCaller(store: ErpStore, user: User, employeeId: string) {
  if (!canViewPayroll(user)) return null
  return store.employees.find((employee) => employee.id === employeeId)?.payroll || null
}

export function createDayCloseTemplate(
  store: ErpStore,
  user: User,
  input: { name: string; department: string; lines: Array<{ key: string; label: string }> },
): DayCloseTemplate {
  if (!canWriteTemplates(user)) throw new Error('Permission denied')
  const template: DayCloseTemplate = {
    id: newId('DCT'),
    name: input.name,
    department: input.department,
    lines: input.lines || [],
  }
  store.dayCloseTemplates.push(template)
  return template
}

export function updateDayCloseTemplate(
  store: ErpStore,
  user: User,
  id: string,
  patch: Partial<Pick<DayCloseTemplate, 'name' | 'department' | 'lines'>>,
) {
  if (!canWriteTemplates(user)) throw new Error('Permission denied')
  const template = store.dayCloseTemplates.find((row) => row.id === id)
  if (!template) throw new Error('Template not found')
  Object.assign(template, patch)
  return template
}
