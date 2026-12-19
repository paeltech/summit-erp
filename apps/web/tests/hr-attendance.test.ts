import { beforeEach, describe, expect, it } from 'vitest'
import { createEmployee, recordAttendance } from '../server/domain/hr'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('HR attendance', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('records punches and roster rows for unlinked employees', () => {
    const store = useStore()
    const employee = createEmployee(store, {
      name: 'Unlinked Punch',
      department: 'Warehouse',
      shift: 'Day A',
    })
    expect(employee.attendanceOnly).toBe(true)

    const punch = recordAttendance(store, {
      employeeId: employee.id,
      date: '2026-12-19',
      clockIn: '07:02',
      clockOut: '16:05',
      kind: 'punch',
    })
    const roster = recordAttendance(store, {
      employeeId: employee.id,
      date: '2026-12-20',
      kind: 'roster',
      shift: 'Day A',
    })

    expect(punch.employeeId).toBe(employee.id)
    expect(roster.kind).toBe('roster')
    expect(store.hrAttendance.filter((row) => row.employeeId === employee.id)).toHaveLength(2)
  })
})
