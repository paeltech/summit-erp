import { beforeEach, describe, expect, it } from 'vitest'
import { createEmployee, updateEmployee } from '../server/domain/hr'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('HR employees', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('creates an unlinked employee with attendanceOnly and no linkedUserId', () => {
    const store = useStore()
    const employee = createEmployee(store, {
      name: 'Asha Attendance',
      department: 'Production',
      shift: 'Day A',
    })
    expect(employee.linkedUserId).toBeUndefined()
    expect(employee.attendanceOnly).toBe(true)
    expect(store.employees.some((row) => row.id === employee.id)).toBe(true)
  })

  it('links an existing user and rejects an unknown user id', () => {
    const store = useStore()
    const linked = createEmployee(store, {
      name: 'Rehema Linked',
      department: 'Production',
      shift: 'Day A',
      linkedUserId: 'u-op',
    })
    expect(linked.linkedUserId).toBe('u-op')
    expect(linked.attendanceOnly).toBe(false)

    expect(() =>
      createEmployee(store, {
        name: 'Unknown Link',
        department: 'Production',
        linkedUserId: 'u-does-not-exist',
      }),
    ).toThrow(/user/i)
  })

  it('requires a dayBoundary for ops employees who will close days', () => {
    const store = useStore()
    expect(() =>
      createEmployee(store, {
        name: 'Closer Missing Boundary',
        department: 'Warehouse',
        shift: 'Day A',
        closesDays: true,
      }),
    ).toThrow(/dayBoundary|day boundary/i)

    const calendar = createEmployee(store, {
      name: 'Calendar Closer',
      department: 'Warehouse',
      shift: 'Day A',
      closesDays: true,
      dayBoundary: { kind: 'calendar', timezone: 'Africa/Dar_es_Salaam' },
    })
    expect(calendar.dayBoundary).toEqual({ kind: 'calendar', timezone: 'Africa/Dar_es_Salaam' })

    const shift = updateEmployee(store, calendar.id, {
      dayBoundary: { kind: 'shift', timezone: 'Africa/Dar_es_Salaam', shiftId: 'Day A' },
    })
    expect(shift.dayBoundary?.kind).toBe('shift')
    expect(shift.dayBoundary?.shiftId).toBe('Day A')
  })
})
