import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { newId, postEvent } from '../../utils/posting'
import { z } from 'zod'

const schema = z.object({
  type: z.enum(['call', 'meeting', 'task', 'note']),
  subject: z.string().min(1),
  accountId: z.string().optional(),
  opportunityId: z.string().optional(),
  dueAt: z.string().optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.write')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const activity = {
    id: newId('ACT'),
    type: body.type,
    subject: body.subject,
    accountId: body.accountId,
    opportunityId: body.opportunityId,
    dueAt: body.dueAt,
    status: 'Open',
    ownerId: user.id,
  }
  store.activities.unshift(activity)

  postEvent(user, {
    type: 'ActivityLogged',
    sourceType: 'Activity',
    sourceId: activity.id,
    payload: { type: body.type, subject: body.subject },
  })

  await persistStore()
  return { activity }
})
