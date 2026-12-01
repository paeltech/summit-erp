import { PERMISSION_CATALOG } from '../../domain/roles'
import { useStore } from '../../domain/store'
import { assertCan } from '../../domain/permissions'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'admin.*')
  const store = useStore()
  return {
    roles: store.roles,
    catalog: PERMISSION_CATALOG,
  }
})
