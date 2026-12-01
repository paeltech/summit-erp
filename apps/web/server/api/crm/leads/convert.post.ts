import { useStore, persistStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'
import { assertCan } from '../../../domain/permissions'
import { newId, postEvent } from '../../../utils/posting'
import { z } from 'zod'

const schema = z.object({
  leadId: z.string(),
  accountName: z.string().optional(),
  opportunityName: z.string().optional(),
  amount: z.number().positive().optional(),
  stage: z.string().default('Qualify'),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.write')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const lead = store.leads.find((l) => l.id === body.leadId)
  if (!lead) throw createError({ statusCode: 404, statusMessage: 'Lead not found' })
  if (lead.status === 'Converted') {
    throw createError({ statusCode: 400, statusMessage: 'Lead already converted' })
  }

  const accountId = newId('ACC')
  const contactId = newId('CT')
  const oppId = newId('OPP')

  const account = {
    id: accountId,
    name: body.accountName || lead.company,
    type: 'Prospect',
    region: 'TBD',
    ownerId: lead.ownerId,
    creditLimit: 0,
    terms: 'TBD',
    tags: ['converted-lead'],
    status: 'Active',
  }
  const contact = {
    id: contactId,
    accountId,
    name: lead.name,
    email: lead.email,
    role: 'Primary',
  }
  const opportunity = {
    id: oppId,
    accountId,
    leadId: lead.id,
    name: body.opportunityName || `${lead.company} — initial opportunity`,
    stage: body.stage,
    amount: body.amount || 5_000_000,
    probability: 25,
    expectedClose: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
    ownerId: lead.ownerId,
    status: 'Open',
  }

  store.accounts.push(account)
  store.contacts.push(contact)
  store.opportunities.push(opportunity)
  lead.status = 'Converted'

  postEvent(user, {
    type: 'LeadConverted',
    sourceType: 'Lead',
    sourceId: lead.id,
    payload: { accountId, contactId, opportunityId: oppId },
  })

  await persistStore()
  return { account, contact, opportunity, lead }
})
