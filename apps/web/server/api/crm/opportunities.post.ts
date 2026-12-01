import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { newId, postEvent } from '../../utils/posting'
import { z } from 'zod'

const schema = z.object({
  accountId: z.string(),
  name: z.string().min(1),
  stage: z.string().default('Qualify'),
  amount: z.number().positive(),
  probability: z.number().min(0).max(100).default(30),
  expectedClose: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.write')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  if (!store.accounts.find((a) => a.id === body.accountId)) {
    throw createError({ statusCode: 404, statusMessage: 'Account not found' })
  }

  const opportunity = {
    id: newId('OPP'),
    accountId: body.accountId,
    name: body.name,
    stage: body.stage,
    amount: body.amount,
    probability: body.probability,
    expectedClose: body.expectedClose,
    ownerId: user.id,
    status: 'Open',
  }
  store.opportunities.push(opportunity)

  postEvent(user, {
    type: 'OpportunityCreated',
    sourceType: 'Opportunity',
    sourceId: opportunity.id,
    payload: { accountId: body.accountId, amount: body.amount, stage: body.stage },
  })

  await persistStore()
  return { opportunity }
})
