import { beforeEach, describe, expect, it } from 'vitest'
import { can } from '../server/domain/permissions'
import { PERMISSION_CATALOG, createSeedRoles } from '../server/domain/roles'
import { resetStore, useStore } from '../server/domain/store'

describe('CMS editor role scope', () => {
  beforeEach(() => {
    resetStore()
  })

  it('seeds cms_editor with cms permissions only', () => {
    const role = createSeedRoles().find((r) => r.id === 'cms_editor')
    expect(role).toBeTruthy()
    expect(role!.permissions.sort()).toEqual(['cms.publish', 'cms.read', 'cms.write'])
    expect(useStore().users.some((u) => u.role === 'cms_editor')).toBe(true)
  })

  it('denies ERP, HR, finance, and admin permissions', () => {
    expect(can('cms_editor', 'cms.read')).toBe(true)
    expect(can('cms_editor', 'cms.write')).toBe(true)
    expect(can('cms_editor', 'cms.publish')).toBe(true)
    expect(can('cms_editor', 'inventory.transfer')).toBe(false)
    expect(can('cms_editor', 'workforce.write')).toBe(false)
    expect(can('cms_editor', 'finance.post')).toBe(false)
    expect(can('cms_editor', 'admin.*')).toBe(false)
    expect(can('cms_editor', 'hr.read')).toBe(false)
  })

  it('adds a cms catalog group without dropping make, sell, run, or admin', () => {
    const groups = new Set(PERMISSION_CATALOG.map((p) => p.group))
    expect(groups).toEqual(new Set(['make', 'sell', 'run', 'admin', 'cms']))
    expect(PERMISSION_CATALOG.map((p) => p.id)).toEqual(expect.arrayContaining(['cms.read', 'cms.write', 'cms.publish']))
  })
})
