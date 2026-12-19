import { opsGatePayload } from '../../domain/day-close'
import { useStore } from '../../domain/store'
import { requireDayCloseAccess } from '../../utils/day-close-gate'
import { requireUser } from '../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  requireDayCloseAccess(user)
  return opsGatePayload(useStore(), user)
})
