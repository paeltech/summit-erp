import { beforeEach, describe, expect, it } from 'vitest'
import {
  approveDayCloseSession,
  enrichDayCloseSessionLabels,
  openDayCloseSession,
  returnDayCloseSession,
  submitDayCloseSession,
  updateDayCloseLines,
} from '../server/domain/day-close'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('day-close sessions', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
    useStore().dayCloseSessions = []
  })

  it('opens when Better Auth replaces the ERP user id', () => {
    const store = useStore()
    const seeded = store.users.find((user) => user.id === 'u-op')!
    const authUser = { ...seeded, id: 'better-auth-operator' }
    const session = openDayCloseSession(store, authUser, new Date('2026-12-19T10:00:00.000Z'))
    expect(session.employeeId).toBe('EMP-02')
    expect(session.closeUnitKind).toBe('shift')
  })

  it('opens for admin after Better Auth replaces the ERP user id', () => {
    const store = useStore()
    const seeded = store.users.find((user) => user.id === 'u-admin')!
    const authUser = { ...seeded, id: 'better-auth-admin' }
    const session = openDayCloseSession(store, authUser, new Date('2026-12-19T10:00:00.000Z'))
    expect(session.employeeId).toBeTruthy()
    expect(store.employees.find((row) => row.id === session.employeeId)?.linkedUserId).toBe('u-admin')
  })

  it('opens on the employee calendar or shift close unit', () => {
    const store = useStore()
    const calendarUser = store.users.find((user) => user.id === 'u-recv')!
    const shiftUser = store.users.find((user) => user.id === 'u-op')!
    const at = new Date('2026-12-19T10:00:00.000Z')

    const calendar = openDayCloseSession(store, calendarUser, at)
    expect(calendar.closeUnitKind).toBe('calendar')
    expect(calendar.timezone).toBe('Africa/Dar_es_Salaam')
    expect(calendar.closeUnitKey).toMatch(/2026-12-19/)
    expect(calendar.closeUnitKey).not.toMatch(/Day A/)

    const shift = openDayCloseSession(store, shiftUser, at)
    expect(shift.closeUnitKind).toBe('shift')
    expect(shift.timezone).toBe('Africa/Dar_es_Salaam')
    expect(shift.shiftId).toBe('Day A')
    expect(shift.closeUnitKey).toMatch(/Day A/)
    expect(shift.closeUnitKey).toMatch(/2026-12-19/)
  })

  it('snapshots WO, pick, QC, and roster expecteds at open', () => {
    const store = useStore()
    const user = store.users.find((row) => row.id === 'u-op')!
    const session = openDayCloseSession(store, user, new Date('2026-12-19T10:00:00.000Z'))
    const sources = new Set(session.lines.map((line) => line.sourceType))
    expect(sources.has('workOrder')).toBe(true)
    expect(sources.has('pick')).toBe(true)
    expect(sources.has('qc')).toBe(true)
    expect(sources.has('roster')).toBe(true)
    expect(session.lines.every((line) => line.expectedQty === line.actualQty || line.actualQty === line.expectedQty)).toBe(true)
    expect(session.lines.some((line) => line.sourceId === 'WO-2610-03' || line.sourceId === 'WO-2610-04')).toBe(true)
    const workOrderLines = session.lines.filter((line) => line.sourceType === 'workOrder')
    expect(workOrderLines.length).toBeGreaterThan(0)
    for (const line of workOrderLines) {
      const workOrder = store.workOrders.find((row) => row.id === line.sourceId)!
      const product = store.products.find((row) => row.id === workOrder.productId)
      expect(line.label).toContain(line.sourceId)
      expect(line.label).not.toBe(`WO ${line.sourceId}`)
      if (product?.name) expect(line.label).toContain(product.name)
      if (workOrder.targetLitres) expect(line.label).toContain(String(workOrder.targetLitres))
    }
  })

  it('enriches ID-only snapshot labels from the live work order', () => {
    const store = useStore()
    const workOrder = store.workOrders.find((row) => row.id === 'WO-2610-03')!
    const product = store.products.find((row) => row.id === workOrder.productId)!
    const session = {
      id: 'DCS-LABEL-1',
      employeeId: 'EMP-02',
      userId: 'u-op',
      closeUnitKey: 'Africa/Dar_es_Salaam:Day A:2026-12-19',
      closeUnitKind: 'shift' as const,
      timezone: 'Africa/Dar_es_Salaam',
      shiftId: 'Day A',
      status: 'open' as const,
      openedAt: '2026-12-19T04:00:00.000Z',
      lines: [
        {
          id: 'LN-LABEL-1',
          sessionId: 'DCS-LABEL-1',
          key: 'wo:WO-2610-03',
          label: 'WO WO-2610-03',
          sourceType: 'workOrder' as const,
          sourceId: 'WO-2610-03',
          expectedQty: 500,
          actualQty: 500,
        },
      ],
    }
    const enriched = enrichDayCloseSessionLabels(store, session)
    expect(enriched.lines[0]?.label).toContain('WO-2610-03')
    expect(enriched.lines[0]?.label).toContain(product.name)
    expect(enriched.lines[0]?.label).not.toBe('WO WO-2610-03')
    expect(enriched.lines[0]?.expectedQty).toBe(500)
  })

  it('throws when expected_qty changes without a reason', () => {
    const store = useStore()
    const user = store.users.find((row) => row.id === 'u-op')!
    const session = openDayCloseSession(store, user, new Date('2026-12-19T10:00:00.000Z'))
    const line = session.lines[0]!
    const originalExpected = line.expectedQty
    expect(() =>
      updateDayCloseLines(store, user, session.id, [{ id: line.id, expectedQty: originalExpected + 1 }]),
    ).toThrow(/reason/i)
    const updated = updateDayCloseLines(store, user, session.id, [
      { id: line.id, expectedQty: originalExpected + 1, expectedAdjustReason: 'Recount' },
    ])
    expect(updated.lines.find((row) => row.id === line.id)?.expectedQty).toBe(originalExpected + 1)
  })

  it('submit sets submitted and does not close', () => {
    const store = useStore()
    const user = store.users.find((row) => row.id === 'u-op')!
    const session = openDayCloseSession(store, user, new Date('2026-12-19T10:00:00.000Z'))
    const submitted = submitDayCloseSession(store, user, session.id)
    expect(submitted.status).toBe('submitted')
    expect(submitted.status).not.toBe('closed')
  })

  it('approve requires submit, sets reviewed_by, and closes', () => {
    const store = useStore()
    const operator = store.users.find((row) => row.id === 'u-op')!
    const supervisor = store.users.find((row) => row.id === 'u-prod')!
    const session = openDayCloseSession(store, operator, new Date('2026-12-19T10:00:00.000Z'))
    expect(() => approveDayCloseSession(store, supervisor, session.id)).toThrow(/submit/i)
    submitDayCloseSession(store, operator, session.id)
    expect(() => approveDayCloseSession(store, operator, session.id)).toThrow(/supervisor|self|permission|forbidden/i)
    const closed = approveDayCloseSession(store, supervisor, session.id)
    expect(closed.status).toBe('closed')
    expect(closed.reviewedBy).toBe(supervisor.id)
  })

  it('return lets the operator edit again', () => {
    const store = useStore()
    const operator = store.users.find((row) => row.id === 'u-op')!
    const supervisor = store.users.find((row) => row.id === 'u-prod')!
    const session = openDayCloseSession(store, operator, new Date('2026-12-19T10:00:00.000Z'))
    submitDayCloseSession(store, operator, session.id)
    const returned = returnDayCloseSession(store, supervisor, session.id)
    expect(returned.status).toBe('returned')
    const line = returned.lines[0]!
    const originalActual = line.actualQty
    const edited = updateDayCloseLines(store, operator, session.id, [{ id: line.id, actualQty: originalActual + 2 }])
    expect(edited.lines.find((row) => row.id === line.id)?.actualQty).toBe(originalActual + 2)
    expect(edited.status).toBe('returned')
  })
})
