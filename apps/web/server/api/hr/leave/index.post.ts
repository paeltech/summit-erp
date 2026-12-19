import { z } from 'zod'
import { requestLeave } from '../../../domain/hr'
import { assertCan } from '../../../domain/permissions'
import { withStoreMutation } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

const schema = z.object({
  employeeId: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  reason: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.write')
  const body = schema.parse(await readBody(event))
  try {
    return await withStoreMutation((store) => ({ leave: requestLeave(store, body) }))
  } catch (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Could not request leave',
    })
  }
})
