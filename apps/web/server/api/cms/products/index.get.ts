import { listCmsProducts } from '../../../domain/cms'
import { assertCan } from '../../../domain/permissions'
import { requireUser } from '../../../utils/session'
import { ensureStore } from '../../../domain/store'

export default defineEventHandler(async (event) => {
  await ensureStore()
  const user = await requireUser(event)
  assertCan(user.role, 'cms.read')
  return { products: await listCmsProducts() }
})
