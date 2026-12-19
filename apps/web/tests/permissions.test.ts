import { beforeEach, describe, expect, it } from 'vitest'
import { can, permissionsForRole } from '../server/domain/permissions'
import {
  PERMISSION_CATALOG,
  PERMISSION_IDS,
  createSeedRoles,
  permissionForPath,
  validateRoles,
} from '../server/domain/roles'
import { resetStore, useStore } from '../server/domain/store'
import type { RoleDefinition } from '../server/domain/types'

describe('seed roles RBAC', () => {
  beforeEach(() => {
    resetStore()
  })

  it('seeds one active definition per demo user role', () => {
    const store = useStore()
    const roleIds = new Set(store.roles.map((r) => r.id))
    expect(store.roles.length).toBeGreaterThanOrEqual(15)
    expect(store.roles.every((r) => r.active && r.system)).toBe(true)
    for (const user of store.users) {
      expect(roleIds.has(user.role)).toBe(true)
    }
  })

  it('covers Make / Sell / Run / Admin permission catalog groups', () => {
    const groups = new Set(PERMISSION_CATALOG.map((p) => p.group))
    expect(groups).toEqual(new Set(['make', 'sell', 'run', 'admin', 'cms']))
    expect(PERMISSION_IDS).toContain('admin.*')
    expect(PERMISSION_IDS).toContain('receiving.post')
    expect(PERMISSION_IDS).toContain('finance.post')
    expect(PERMISSION_IDS).toEqual(expect.arrayContaining(['hr.read', 'hr.write', 'hr.leave.approve', 'hr.payroll.read']))
    expect(can('cms_editor', 'hr.read')).toBe(false)
    expect(can('cms_editor', 'hr.write')).toBe(false)
    expect(can('cms_editor', 'hr.leave.approve')).toBe(false)
    expect(can('cms_editor', 'hr.payroll.read')).toBe(false)
  })

  it('grants admin full access via admin.*', () => {
    expect(can('admin', 'admin.*')).toBe(true)
    expect(can('admin', 'procurement.write')).toBe(true)
    expect(can('admin', 'finance.post')).toBe(true)
    expect(permissionsForRole('admin')).toEqual(['admin.*'])
  })

  it('smokes distinct seed roles against journey permissions', () => {
    // Make
    expect(can('receiving', 'receiving.post')).toBe(true)
    expect(can('receiving', 'procurement.write')).toBe(false)
    expect(can('quality_manager', 'quality.disposition')).toBe(true)
    expect(can('chemist', 'quality.disposition')).toBe(false)
    expect(can('operator', 'production.execute')).toBe(true)
    expect(can('operator', 'production.release')).toBe(false)
    expect(can('procurement', 'procurement.write')).toBe(true)
    expect(can('warehouse', 'inventory.transfer')).toBe(true)

    // Sell
    expect(can('sales', 'crm.write')).toBe(true)
    expect(can('sales', 'finance.post')).toBe(false)
    expect(can('dispatch', 'fulfillment.write')).toBe(true)
    expect(can('finance', 'finance.post')).toBe(true)
    expect(can('finance', 'crm.write')).toBe(false)

    // Run
    expect(can('hr', 'workforce.write')).toBe(true)
    expect(can('hr', 'hr.read')).toBe(true)
    expect(can('hr', 'hr.write')).toBe(true)
    expect(can('hr', 'hr.leave.approve')).toBe(true)
    expect(can('hr', 'hr.payroll.read')).toBe(true)
    expect(can('hr', 'analytics.read')).toBe(false)
    expect(can('maintenance', 'maintenance.write')).toBe(true)
    expect(can('gm', 'analytics.read')).toBe(true)
    expect(can('gm', 'admin.*')).toBe(false)

    // Admin gated
    expect(can('sales', 'admin.*')).toBe(false)
    expect(can('production_manager', 'admin.*')).toBe(false)
  })

  it('denies access when a role is disabled', () => {
    const store = useStore()
    const sales = store.roles.find((r) => r.id === 'sales')!
    sales.active = false
    expect(can('sales', 'crm.read')).toBe(false)
    expect(permissionsForRole('sales')).toEqual([])
  })

  it('picks up admin-configured permission changes at runtime', () => {
    const store = useStore()
    const sales = store.roles.find((r) => r.id === 'sales')!
    expect(can('sales', 'finance.post')).toBe(false)
    sales.permissions = [...sales.permissions, 'finance.post']
    expect(can('sales', 'finance.post')).toBe(true)
  })

  it('maps journey routes to permissions', () => {
    expect(permissionForPath('/admin/roles')).toBe('admin.*')
    expect(permissionForPath('/make-and-trace/procurement')).toBe('procurement.read')
    expect(permissionForPath('/make-and-trace/quality/inspections')).toBe('quality.read')
    expect(permissionForPath('/sell-and-settle/fulfillment/pick')).toBe('fulfillment.write')
    expect(permissionForPath('/run-and-improve/analytics')).toBe('analytics.read')
    expect(permissionForPath('/')).toBeNull()
    expect(permissionForPath('/auth/sign-in')).toBeNull()
  })

  it('validates role updates and protects admin capability', () => {
    const roles = createSeedRoles()
    expect(validateRoles(roles)).toBeNull()

    const noAdmin = roles.map((r) =>
      r.id === 'admin' ? { ...r, active: false } : r,
    ) as RoleDefinition[]
    expect(validateRoles(noAdmin)).toMatch(/admin\.\*/)

    const badPerm: RoleDefinition[] = [
      {
        id: 'custom',
        label: 'Custom',
        description: '',
        permissions: ['not.a.real.permission'],
        active: true,
        system: false,
      },
      ...roles,
    ]
    expect(validateRoles(badPerm)).toMatch(/Unknown permission/)
  })
})
