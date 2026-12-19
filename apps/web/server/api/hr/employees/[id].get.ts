import { canViewPayroll, redactEmployee } from '../../../domain/hr'
import { assertCan } from '../../../domain/permissions'
import { useStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.read')
  const id = getRouterParam(event, 'id')
  const employee = useStore().employees.find((row) => row.id === id)
  if (!employee) throw createError({ statusCode: 404, statusMessage: 'Employee not found' })
  return { employee: redactEmployee(employee, canViewPayroll(user)) }
})
