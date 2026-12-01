import { useStore } from './store'
import type { Role, RoleDefinition } from './types'

export function getRoleDefinition(roleId: Role): RoleDefinition | undefined {
  return useStore().roles.find((r) => r.id === roleId)
}

export function permissionsForRole(roleId: Role): string[] {
  const role = getRoleDefinition(roleId)
  if (!role || !role.active) return []
  return [...role.permissions]
}

export function can(role: Role, permission: string) {
  const def = getRoleDefinition(role)
  if (!def || !def.active) return false
  if (def.permissions.includes('admin.*')) return true
  return def.permissions.includes(permission)
}

export function assertCan(role: Role, permission: string) {
  if (!can(role, permission)) {
    throw createError({ statusCode: 403, statusMessage: `Permission denied: ${permission}` })
  }
}
