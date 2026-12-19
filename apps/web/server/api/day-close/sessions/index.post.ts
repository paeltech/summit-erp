import { z } from 'zod'
import { enrichDayCloseSessionLabels, openDayCloseSession } from '../../../domain/day-close'
import { withStoreMutation } from '../../../domain/store'
import { requireDayCloseAccess } from '../../../utils/day-close-gate'
import { requireUser } from '../../../utils/session'

const schema = z.object({
  at: z.string().optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  const body = schema.parse((await readBody(event)) || {})
  try {
    return await withStoreMutation((store) => ({
      session: enrichDayCloseSessionLabels(store, openDayCloseSession(store, user, body.at ? new Date(body.at) : new Date())),
    }))
  } catch (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Could not open session',
    })
  }
})
