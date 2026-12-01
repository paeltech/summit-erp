import { deleteEntity, resolveResource } from '../../../domain/entities'
import { assertCan } from '../../../domain/permissions'
import { withStoreMutation } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const resourceName = getRouterParam(event, 'resource') || ''
  const id = getRouterParam(event, 'id') || ''
  const def = resolveResource(resourceName)
  assertCan(user.role, def.writePermission)

  const entity = await withStoreMutation((store) => deleteEntity(store, def.key, id, user))
  return { entity }
})
