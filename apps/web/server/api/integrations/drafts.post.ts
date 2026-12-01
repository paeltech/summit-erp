import { requireUser } from '../../utils/session'
import { saveOfflineDraft } from '../../integrations/adapters'
import { z } from 'zod'

const schema = z.object({
  kind: z.string().min(1),
  payload: z.record(z.string(), z.unknown()),
})

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const body = schema.parse(await readBody(event))
  const draft = saveOfflineDraft(body.kind, body.payload)
  return {
    draft,
    notice: 'Draft saved locally for sync. It does not change inventory balances until the server acknowledges a posting.',
  }
})
