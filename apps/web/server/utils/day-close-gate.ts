import { assertOpsAllowed, canAccessDayClose, opsGatePayload } from '../domain/day-close'
import type { ErpStore, User } from '../domain/types'

export function requireDayCloseAccess(user: User) {
  if (!canAccessDayClose(user)) {
    throw createError({ statusCode: 403, statusMessage: 'Permission denied' })
  }
}

export function rejectIfOpsBlocked(store: ErpStore, user: User, action: 'transfer' | 'workOrder') {
  try {
    assertOpsAllowed(store, user, action)
  } catch (error) {
    throw createError({
      statusCode: 409,
      statusMessage: error instanceof Error ? error.message : 'Close day required',
      data: { code: 'block_ops', ...opsGatePayload(store, user) },
    })
  }
}
