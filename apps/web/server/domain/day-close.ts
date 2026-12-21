import { can } from './permissions'
import type {
  DayCloseLine,
  DayCloseSession,
  DayCloseSessionStatus,
  Employee,
  ErpStore,
  User,
  WorkOrder,
} from './types'
import { newId } from '../utils/posting'
import { resolveItemUom } from './measure'

const INCOMPLETE: DayCloseSessionStatus[] = ['open', 'in_progress', 'submitted', 'returned']
const EDITABLE: DayCloseSessionStatus[] = ['open', 'in_progress', 'returned']

export function isSupervisor(user: User) {
  return can(user.role, 'admin.*') || can(user.role, 'production.release') || user.role === 'quality_manager'
}

export function canAccessDayClose(user: User) {
  return user.role !== 'cms_editor' && user.role !== 'unassigned'
}

export function employeeForUser(store: ErpStore, user: User): Employee | undefined {
  const direct = store.employees.find((row) => row.linkedUserId === user.id)
  if (direct) return direct
  const seeded = store.users.find((row) => row.email.toLowerCase() === user.email.toLowerCase())
  if (seeded) {
    const linked = store.employees.find((row) => row.linkedUserId === seeded.id)
    if (linked) return linked
  }
  return store.employees.find((row) => row.name === user.name && row.closesDays !== false)
}

function dateInZone(at: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at)
}

export function closeUnitFor(employee: Employee, at: Date) {
  const timezone = employee.dayBoundary?.timezone || 'Africa/Dar_es_Salaam'
  const kind = employee.dayBoundary?.kind || 'calendar'
  const date = dateInZone(at, timezone)
  if (kind === 'shift') {
    const shiftId = employee.dayBoundary?.shiftId || employee.shift || 'Day A'
    return { kind, timezone, shiftId, key: `${timezone}:${shiftId}:${date}`, date }
  }
  return { kind: 'calendar' as const, timezone, shiftId: undefined, key: `${timezone}:${date}`, date }
}

function templateFor(store: ErpStore, employee: Employee) {
  const job = store.hrJobs.find((row) => row.id === employee.jobId)
  if (job?.dayCloseTemplateId) {
    return store.dayCloseTemplates.find((row) => row.id === job.dayCloseTemplateId)
  }
  const byDept = store.dayCloseTemplates.find(
    (row) => row.department.toLowerCase() === employee.department.toLowerCase(),
  )
  return byDept || store.dayCloseTemplates[0]
}

export function workOrderCloseLabel(store: ErpStore, workOrder: WorkOrder) {
  const product = store.products.find((row) => row.id === workOrder.productId)
  const parts = [`WO ${workOrder.id}`]
  if (workOrder.description) parts.push(workOrder.description)
  else if (product?.name) parts.push(product.name)
  else if (product?.brand) parts.push(product.brand)
  if (workOrder.targetLitres) parts.push(`${workOrder.targetLitres} ${workOrder.uom || 'L'}`)
  if (workOrder.status) parts.push(workOrder.status)
  return parts.join(' · ')
}

function isIdOnlyWorkOrderLabel(label: string, sourceId: string) {
  const trimmed = label.trim()
  return !trimmed || trimmed === sourceId || trimmed === `WO ${sourceId}`
}

function dayCloseLineUom(store: ErpStore, line: DayCloseLine) {
  if (line.uom) return line.uom
  if (line.sourceType === 'workOrder') {
    const workOrder = store.workOrders.find((row) => row.id === line.sourceId)
    return resolveItemUom(store, workOrder?.productId)
  }
  if (line.sourceType === 'pick') return 'case'
  if (line.sourceType === 'qc') {
    const inspection = store.inspections.find((row) => row.id === line.sourceId)
    const incoming = store.incomingLots.find((row) => row.id === inspection?.lotId)
    const finished = store.finishedLots.find((row) => row.id === inspection?.lotId)
    return resolveItemUom(store, incoming?.productId || finished?.productId)
  }
  if (line.sourceType === 'roster') return 'count'
  return ''
}

export function enrichDayCloseSessionLabels(store: ErpStore, session: DayCloseSession): DayCloseSession {
  return {
    ...session,
    lines: session.lines.map((line) => {
      const uom = dayCloseLineUom(store, line)
      if (line.sourceType !== 'workOrder') return { ...line, uom }
      const workOrder = store.workOrders.find((row) => row.id === line.sourceId)
      if (!workOrder) return { ...line, uom }
      if (!isIdOnlyWorkOrderLabel(line.label, line.sourceId)) return { ...line, uom }
      return { ...line, uom, label: workOrderCloseLabel(store, workOrder) }
    }),
  }
}

function collectExpecteds(store: ErpStore, employee: Employee, sessionId: string, date: string): DayCloseLine[] {
  const lines: DayCloseLine[] = []
  const push = (
    sourceType: DayCloseLine['sourceType'],
    sourceId: string,
    label: string,
    expectedQty: number,
    key: string,
  ) => {
    lines.push({
      id: newId('LN'),
      sessionId,
      key,
      label,
      sourceType,
      sourceId,
      expectedQty,
      actualQty: expectedQty,
    })
  }

  for (const wo of store.workOrders.filter((row) => row.status === 'Released' || row.status === 'In progress')) {
    push('workOrder', wo.id, workOrderCloseLabel(store, wo), wo.targetLitres || 1, `wo:${wo.id}`)
  }
  for (const shipment of store.shipments.filter((row) => row.status === 'Picked' || row.status === 'Reserved')) {
    push('pick', shipment.id, `Pick ${shipment.id}`, shipment.cases || 1, `pick:${shipment.id}`)
  }
  for (const order of store.salesOrders.filter((row) => row.status === 'Reserved' || row.status === 'Picked')) {
    if (!lines.some((line) => line.sourceType === 'pick' && line.sourceId === order.id)) {
      push('pick', order.id, `Pick ${order.id}`, order.lines.reduce((sum, line) => sum + line.cases, 0) || 1, `pick:${order.id}`)
    }
  }
  for (const inspection of store.inspections.filter((row) => row.status === 'Pending')) {
    push('qc', inspection.id, `QC ${inspection.id}`, inspection.scopedQty || 1, `qc:${inspection.id}`)
  }
  const roster = store.hrAttendance.filter((row) => row.employeeId === employee.id || row.date === date)
  push('roster', employee.id, `Roster ${employee.name}`, roster.length || 1, `roster:${employee.id}`)

  const template = templateFor(store, employee)
  for (const line of template?.lines || []) {
    if (!lines.some((row) => row.key === line.key)) {
      push('template', template!.id, line.label, 0, line.key)
    }
  }
  return lines
}

function journal(
  store: ErpStore,
  actor: User,
  type: string,
  session: DayCloseSession,
) {
  store.journal.unshift({
    id: newId('EVT'),
    type,
    actorId: actor.id,
    actorName: actor.name,
    at: new Date().toISOString(),
    facilityId: actor.facilityId,
    sourceType: 'DayCloseSession',
    sourceId: session.id,
    payload: { status: session.status, closeUnitKey: session.closeUnitKey, reviewedBy: session.reviewedBy || null },
  })
}

function sessionOrThrow(store: ErpStore, id: string) {
  const session = store.dayCloseSessions.find((row) => row.id === id)
  if (!session) throw new Error('Session not found')
  return session
}

export function openDayCloseSession(store: ErpStore, user: User, at: Date = new Date()): DayCloseSession {
  store.dayCloseSessions ||= []
  const employee = employeeForUser(store, user)
  if (!employee) throw new Error('No linked employee for day close')
  const unit = closeUnitFor(employee, at)
  const existing = store.dayCloseSessions.find(
    (row) => row.employeeId === employee.id && row.closeUnitKey === unit.key,
  )
  if (existing) return existing

  const id = newId('DCS')
  const template = templateFor(store, employee)
  const session: DayCloseSession = {
    id,
    employeeId: employee.id,
    userId: user.id,
    templateId: template?.id,
    closeUnitKey: unit.key,
    closeUnitKind: unit.kind,
    timezone: unit.timezone,
    shiftId: unit.shiftId,
    status: 'open',
    openedAt: at.toISOString(),
    lines: collectExpecteds(store, employee, id, unit.date),
  }
  store.dayCloseSessions.push(session)
  return session
}

export function updateDayCloseLines(
  store: ErpStore,
  user: User,
  sessionId: string,
  patches: Array<{ id: string; expectedQty?: number; actualQty?: number; expectedAdjustReason?: string; note?: string }>,
) {
  const session = sessionOrThrow(store, sessionId)
  if (!EDITABLE.includes(session.status)) throw new Error('Session is not editable')
  const employee = employeeForUser(store, user)
  if (!isSupervisor(user) && employee?.id !== session.employeeId) throw new Error('Permission denied')
  for (const patch of patches) {
    const line = session.lines.find((row) => row.id === patch.id)
    if (!line) throw new Error('Line not found')
    if (patch.expectedQty !== undefined && patch.expectedQty !== line.expectedQty) {
      if (!patch.expectedAdjustReason?.trim()) throw new Error('expected adjust reason required')
      line.expectedQty = patch.expectedQty
      line.expectedAdjustReason = patch.expectedAdjustReason
    }
    if (patch.actualQty !== undefined) line.actualQty = patch.actualQty
    if (patch.note !== undefined) line.note = patch.note
  }
  if (session.status === 'open') session.status = 'in_progress'
  return session
}

export function submitDayCloseSession(store: ErpStore, user: User, sessionId: string) {
  const session = sessionOrThrow(store, sessionId)
  if (!EDITABLE.includes(session.status) && session.status !== 'submitted') {
    throw new Error('Session cannot be submitted')
  }
  const employee = employeeForUser(store, user)
  if (employee?.id !== session.employeeId && !isSupervisor(user)) throw new Error('Permission denied')
  session.status = 'submitted'
  session.submittedAt = new Date().toISOString()
  journal(store, user, 'DayCloseSubmitted', session)
  return session
}

export function approveDayCloseSession(store: ErpStore, user: User, sessionId: string) {
  const session = sessionOrThrow(store, sessionId)
  if (session.status !== 'submitted') throw new Error('Approve requires submit')
  if (!isSupervisor(user)) throw new Error('Supervisor approval required')
  const employee = employeeForUser(store, user)
  if (employee?.id === session.employeeId && !can(user.role, 'admin.*')) {
    throw new Error('Operator cannot self-close')
  }
  session.status = 'closed'
  session.reviewedBy = user.id
  session.closedAt = new Date().toISOString()
  journal(store, user, 'DayCloseApproved', session)
  return session
}

export function returnDayCloseSession(store: ErpStore, user: User, sessionId: string) {
  const session = sessionOrThrow(store, sessionId)
  if (session.status !== 'submitted') throw new Error('Return requires submit')
  if (!isSupervisor(user)) throw new Error('Supervisor return required')
  session.status = 'returned'
  journal(store, user, 'DayCloseReturned', session)
  return session
}

export function waiveDayCloseSession(store: ErpStore, user: User, sessionId: string) {
  const session = sessionOrThrow(store, sessionId)
  if (!isSupervisor(user)) throw new Error('Supervisor waive required')
  if (session.status === 'closed') throw new Error('Closed sessions cannot be waived')
  session.status = 'waived'
  session.reviewedBy = user.id
  journal(store, user, 'DayCloseWaived', session)
  return session
}

export function priorIncompleteSession(store: ErpStore, user: User, at: Date = new Date()) {
  const employee = employeeForUser(store, user)
  if (!employee) return undefined
  const current = closeUnitFor(employee, at)
  return (store.dayCloseSessions || []).find(
    (row) => row.employeeId === employee.id && row.closeUnitKey !== current.key && INCOMPLETE.includes(row.status),
  )
}

export function assertOpsAllowed(
  store: ErpStore,
  user: User,
  action: 'transfer' | 'workOrder' | 'login',
  at: Date = new Date(),
) {
  if (action === 'login') return
  const prior = priorIncompleteSession(store, user, at)
  if (prior) {
    throw new Error(`Prior close unit ${prior.closeUnitKey} is incomplete; close day or request waive`)
  }
}

export function opsGatePayload(store: ErpStore, user: User, at: Date = new Date()) {
  const prior = priorIncompleteSession(store, user, at)
  return {
    policy: 'block_ops' as const,
    blocked: Boolean(prior),
    priorSessionId: prior?.id,
    closeUnitKey: prior?.closeUnitKey,
    status: prior?.status,
  }
}
