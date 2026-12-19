import { z } from 'zod'
import { recordAttendance } from '../../../domain/hr'
import { assertCan } from '../../../domain/permissions'
import { withStoreMutation } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

const schema = z.object({
  employeeId: z.string().min(1),
  date: z.string().min(1),
  kind: z.enum(['punch', 'roster']).default('punch'),
  clockIn: z.string().optional(),
  clockOut: z.string().optional(),
  shift: z.string().optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'hr.write')
  const body = schema.parse(await readBody(event))
  try {
    return await withStoreMutation((store) => ({ attendance: recordAttendance(store, body) }))
  } catch (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Could not record attendance',
    })
  }
})
