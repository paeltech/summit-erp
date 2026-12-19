import { z } from 'zod'
import { createDayCloseTemplate } from '../../../domain/hr'
import { withStoreMutation } from '../../../domain/store'
import { requireDayCloseAccess } from '../../../utils/day-close-gate'
import { requireUser } from '../../../utils/session'

const schema = z.object({
  name: z.string().min(1),
  department: z.string().min(1),
  lines: z.array(z.object({ key: z.string(), label: z.string() })).default([]),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  const body = schema.parse(await readBody(event))
  try {
    return await withStoreMutation((store) => ({ template: createDayCloseTemplate(store, user, body) }))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not create template'
    throw createError({ statusCode: /denied/i.test(message) ? 403 : 400, statusMessage: message })
  }
})
