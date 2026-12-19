import { beforeEach, describe, expect, it } from 'vitest'
import { createEmployee, listEmployeesForCaller, payrollForCaller } from '../server/domain/hr'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('HR payroll redaction', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('omits payroll fields from list DTOs unless the caller has payroll permission', () => {
    const store = useStore()
    const employee = createEmployee(store, {
      name: 'Payroll Person',
      department: 'Finance',
      payroll: { nationalId: 'TZ-SECRET', bankAccount: '001122', salary: 1800000 },
    })

    const sales = store.users.find((user) => user.role === 'sales')!
    const hr = store.users.find((user) => user.role === 'hr')!
    const salesList = listEmployeesForCaller(store, sales)
    const hrList = listEmployeesForCaller(store, hr)
    const salesRow = salesList.find((row) => row.id === employee.id)!
    const hrRow = hrList.find((row) => row.id === employee.id)!

    expect(salesRow).not.toHaveProperty('payroll')
    expect(JSON.stringify(salesRow)).not.toMatch(/TZ-SECRET|001122|1800000/)
    expect(hrRow.payroll?.nationalId).toBe('TZ-SECRET')
    expect(payrollForCaller(store, sales, employee.id)).toBeNull()
    expect(payrollForCaller(store, hr, employee.id)?.salary).toBe(1800000)
  })
})
