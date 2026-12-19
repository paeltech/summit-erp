import { payrollForCaller } from '../../../../domain/hr'
import { assertCan } from '../../../../domain/permissions'
import { useStore } from '../../../../domain/store'
import { requireUser } from '../../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.read')
  assertCan(user.role, 'hr.payroll.read')
  const id = getRouterParam(event, 'id')
  const store = useStore()
  const employee = store.employees.find((row) => row.id === id)
  if (!employee) throw createError({ statusCode: 404, statusMessage: 'Employee not found' })
  return { payroll: payrollForCaller(store, user, employee.id) }
})
