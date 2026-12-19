import { z } from 'zod'
import { updateEmployee } from '../../../../domain/hr'
import { assertCan } from '../../../../domain/permissions'
import { withStoreMutation } from '../../../../domain/store'
import { requireUser } from '../../../../utils/session'

const schema = z.object({
  nationalId: z.string().optional(),
  bankAccount: z.string().optional(),
  salary: z.number().optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.payroll.write')
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Employee id is required' })
  const payroll = schema.parse(await readBody(event))
  return await withStoreMutation((store) => {
    const employee = updateEmployee(store, id, { payroll })
    return { payroll: employee.payroll }
  })
})
