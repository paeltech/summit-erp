import { z, ZodError } from 'zod'
import { assertCreateWorkOrderInput, createWorkOrder } from '../../domain/work-orders'
import { withStoreMutation } from '../../domain/store'
import { assertCan } from '../../domain/permissions'
import { requireUser } from '../../utils/session'
import { rejectIfOpsBlocked } from '../../utils/day-close-gate'

const schema = z.object({
  productId: z.string().min(1),
  definitionId: z.string().min(1).optional(),
  targetQty: z.number().positive(),
  description: z.string().optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'production.release')

  let body: z.infer<typeof schema>
  try {
    body = schema.parse(await readBody(event))
  } catch (error) {
    if (error instanceof ZodError) {
      throw createError({ statusCode: 400, statusMessage: error.issues[0]?.message || 'Invalid payload' })
    }
    throw error
  }

  try {
    return await withStoreMutation((store) => {
      assertCreateWorkOrderInput(store, body)
      rejectIfOpsBlocked(store, user, 'workOrder')
      const workOrder = createWorkOrder(store, user, body)
      return { workOrder }
    })
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Could not create work order',
    })
  }
})
