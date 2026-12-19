import { z } from 'zod'
import { updateDayCloseTemplate } from '../../../domain/hr'
import { withStoreMutation } from '../../../domain/store'
import { requireDayCloseAccess } from '../../../utils/day-close-gate'
import { requireUser } from '../../../utils/session'

const schema = z.object({
  name: z.string().min(1).optional(),
  department: z.string().min(1).optional(),
  lines: z.array(z.object({ key: z.string(), label: z.string() })).optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Template id is required' })
  const body = schema.parse(await readBody(event))
  try {
    return await withStoreMutation((store) => ({ template: updateDayCloseTemplate(store, user, id, body) }))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not update template'
    throw createError({ statusCode: /denied/i.test(message) ? 403 : 400, statusMessage: message })
  }
})
