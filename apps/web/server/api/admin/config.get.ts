import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'admin.*')
  return useStore().config
})
