import { z } from 'zod'
import { transitionLeave } from '../../../../domain/hr'
import { assertCan } from '../../../../domain/permissions'
import { withStoreMutation } from '../../../../domain/store'
import { requireUser } from '../../../../utils/session'

const schema = z.object({
  action: z.enum(['approve', 'reject', 'cancel']).default('approve'),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.leave.approve')
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Leave id is required' })
  const body = schema.parse((await readBody(event)) || {})
  try {
    return await withStoreMutation((store) => ({ leave: transitionLeave(store, id, body.action) }))
  } catch (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Could not update leave',
    })
  }
})
