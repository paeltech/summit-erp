import { z } from 'zod'
import { enrichDayCloseSessionLabels, updateDayCloseLines } from '../../../../domain/day-close'
import { withStoreMutation } from '../../../../domain/store'
import { requireDayCloseAccess } from '../../../../utils/day-close-gate'
import { requireUser } from '../../../../utils/session'

const schema = z.object({
  lines: z.array(
    z.object({
      id: z.string(),
      expectedQty: z.number().optional(),
      actualQty: z.number().optional(),
      expectedAdjustReason: z.string().optional(),
      note: z.string().optional(),
    }),
  ),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Session id is required' })
  const body = schema.parse(await readBody(event))
  try {
    return await withStoreMutation((store) => ({
      session: enrichDayCloseSessionLabels(store, updateDayCloseLines(store, user, id, body.lines)),
    }))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not update lines'
    throw createError({ statusCode: /reason/i.test(message) ? 400 : 400, statusMessage: message })
  }
})
