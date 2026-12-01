import { createEntity, resolveResource } from '../../../domain/entities'
import { assertCan } from '../../../domain/permissions'
import { withStoreMutation } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const resourceName = getRouterParam(event, 'resource') || ''
  const def = resolveResource(resourceName)
  assertCan(user.role, def.writePermission)

  const body = await readBody(event)
  const entity = await withStoreMutation((store) => createEntity(store, def.key, body, user))
  return { entity }
})
