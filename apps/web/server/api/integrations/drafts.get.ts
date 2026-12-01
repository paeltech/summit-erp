import { requireUser } from '../../utils/session'
import { listOfflineDrafts } from '../../integrations/adapters'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  return { drafts: listOfflineDrafts() }
})
