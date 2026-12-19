import { canWriteTemplates } from '../../../../domain/hr'
import { assertCan, can } from '../../../../domain/permissions'
import { useStore } from '../../../../domain/store'
import { requireUser } from '../../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  if (!can(user.role, 'hr.read') && !canWriteTemplates(user)) {
    assertCan(user.role, 'hr.read')
  }
  return { templates: useStore().dayCloseTemplates || [] }
})
