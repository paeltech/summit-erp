import { canWriteTemplates } from '../../../domain/hr'
import { canAccessDayClose } from '../../../domain/day-close'
import { useStore } from '../../../domain/store'
import { requireDayCloseAccess } from '../../../utils/day-close-gate'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  if (!canAccessDayClose(user) && !canWriteTemplates(user)) {
    throw createError({ statusCode: 403, statusMessage: 'Permission denied' })
  }
  return { templates: useStore().dayCloseTemplates || [] }
})
