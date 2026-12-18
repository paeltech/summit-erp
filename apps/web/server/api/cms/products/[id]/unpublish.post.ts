import { unpublishCmsProduct } from '../../../../domain/cms'
import { assertCan } from '../../../../domain/permissions'
import { requireUser } from '../../../../utils/session'
import { ensureStore } from '../../../../domain/store'

export default defineEventHandler(async (event) => {
  await ensureStore()
  const user = await requireUser(event)
  assertCan(user.role, 'cms.publish')
  const id = getRouterParam(event, 'id') || ''
  return unpublishCmsProduct(id, user)
})
