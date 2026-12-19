import { z } from 'zod'
import { canViewPayroll, redactEmployee, updateEmployee } from '../../../domain/hr'
import { assertCan, can } from '../../../domain/permissions'
import { withStoreMutation } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

const schema = z.object({
  name: z.string().min(1).optional(),
  department: z.string().min(1).optional(),
  shift: z.string().optional(),
  jobId: z.string().optional(),
  linkedUserId: z.string().optional(),
  closesDays: z.boolean().optional(),
  dayBoundary: z
    .object({
      kind: z.enum(['calendar', 'shift']),
      timezone: z.string().min(1),
      shiftId: z.string().optional(),
    })
    .optional(),
  payroll: z
    .object({
      nationalId: z.string().optional(),
      bankAccount: z.string().optional(),
      salary: z.number().optional(),
    })
    .optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.write')
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Employee id is required' })
  const body = schema.parse(await readBody(event))
  if (body.payroll && !can(user.role, 'hr.payroll.write') && !can(user.role, 'admin.*')) {
    throw createError({ statusCode: 403, statusMessage: 'Permission denied: hr.payroll.write' })
  }
  try {
    return await withStoreMutation((store) => {
      const employee = updateEmployee(store, id, body)
      return { employee: redactEmployee(employee, canViewPayroll(user)) }
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not update employee'
    throw createError({ statusCode: message.includes('not found') ? 404 : 400, statusMessage: message })
  }
})
