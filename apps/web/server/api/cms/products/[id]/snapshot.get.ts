import { getPublishedSnapshot } from '../../../../domain/cms'
import { assertCan } from '../../../../domain/permissions'
import { requireUser } from '../../../../utils/session'
import { ensureStore } from '../../../../domain/store'

export default defineEventHandler(async (event) => {
  await ensureStore()
  const user = await requireUser(event)
  assertCan(user.role, 'cms.read')
  const id = getRouterParam(event, 'id') || ''
  const publishedOnly = String(getQuery(event).published || '') === '1'
  const snapshot = await getPublishedSnapshot(id, publishedOnly)
  if (!snapshot) {
    throw createError({ statusCode: 404, statusMessage: 'Snapshot not found' })
  }
  return snapshot
})
