import { z } from 'zod'
import { createEmployee, redactEmployee, canViewPayroll } from '../../../domain/hr'
import { assertCan, can } from '../../../domain/permissions'
import { withStoreMutation } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

const schema = z.object({
  name: z.string().min(1),
  department: z.string().min(1),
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
  const body = schema.parse(await readBody(event))
  if (body.payroll && !can(user.role, 'hr.payroll.write') && !can(user.role, 'admin.*')) {
    throw createError({ statusCode: 403, statusMessage: 'Permission denied: hr.payroll.write' })
  }
  try {
    return await withStoreMutation((store) => {
      const employee = createEmployee(store, body)
      return { employee: redactEmployee(employee, canViewPayroll(user)) }
    })
  } catch (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Could not create employee',
    })
  }
})
