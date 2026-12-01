import { z } from 'zod'
import { validateRoles } from '../../domain/roles'
import { useStore, persistStore } from '../../domain/store'
import { assertCan } from '../../domain/permissions'
import { postEvent } from '../../utils/posting'
import { requireUser } from '../../utils/session'
import type { RoleDefinition } from '../../domain/types'

const roleSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string(),
  permissions: z.array(z.string()),
  active: z.boolean(),
  system: z.boolean(),
})

const schema = z.object({
  roles: z.array(roleSchema).min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'admin.*')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const next = body.roles.map((r) => {
    const existing = store.roles.find((x) => x.id === r.id)
    // System roles keep system flag and immutable id; new roles are never system.
    if (existing?.system) {
      return {
        ...r,
        id: existing.id,
        system: true,
      } satisfies RoleDefinition
    }
    return { ...r, system: false } satisfies RoleDefinition
  })

  // Preserve any system roles that were omitted from the payload (cannot delete system roles).
  for (const role of store.roles) {
    if (role.system && !next.some((r) => r.id === role.id)) {
      next.push(role)
    }
  }

  const error = validateRoles(next)
  if (error) {
    throw createError({ statusCode: 400, statusMessage: error })
  }

  store.roles = next

  postEvent(user, {
    type: 'RolesUpdated',
    sourceType: 'RoleDefinition',
    sourceId: 'roles',
    idempotencyKey: `roles-${Date.now()}`,
    payload: { count: next.length, ids: next.map((r) => r.id) },
  })

  await persistStore()
  return { roles: store.roles }
})
