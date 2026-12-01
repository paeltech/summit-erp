import { permissionsForRole } from '../domain/permissions'
import type { User } from '../domain/types'

export type SessionUserPayload = {
  id: string
  email: string
  name: string
  role: string
  facilityId: string
  permissions: string[]
}

export function toSessionUser(user: User): SessionUserPayload {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    facilityId: user.facilityId,
    permissions: permissionsForRole(user.role),
  }
}
