import { beforeEach, describe, expect, it } from 'vitest'
import { createEntity, deleteEntity, listEntities, updateEntity } from '../server/domain/entities'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('entity CRUD (in-memory)', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('creates, updates, and deletes an account', () => {
    const store = useStore()
    const admin = store.users.find((u) => u.role === 'admin')!
    const before = listEntities(store, 'accounts').length

    const created = createEntity(
      store,
      'accounts',
      {
        name: 'Test Account Co',
        type: 'Retail',
        region: 'Northern',
        creditLimit: 1_000_000,
        terms: 'Net 15',
        status: 'Active',
      },
      admin,
    )
    expect(created.id).toMatch(/^ACC-/)
    expect(listEntities(store, 'accounts')).toHaveLength(before + 1)

    const updated = updateEntity(store, 'accounts', created.id, { name: 'Renamed Account' }, admin)
    expect(updated.name).toBe('Renamed Account')

    deleteEntity(store, 'accounts', created.id, admin)
    expect(listEntities(store, 'accounts')).toHaveLength(before)
  })

  it('creates a product and maintenance work order', () => {
    const store = useStore()
    const admin = store.users.find((u) => u.role === 'admin')!
    const product = createEntity(
      store,
      'products',
      {
        sku: 'TEST-SKU-1',
        name: 'Test SKU',
        family: 'wine',
        itemType: 'finished_good',
        uom: 'btl',
        fillMl: 750,
        brand: 'Summit Reserve Wine',
        vintage: '2026',
        origin: 'Tanzania',
        abv: 13.5,
        status: 'draft',
      },
      admin,
    )
    expect(product.sku).toBe('TEST-SKU-1')

    const asset = store.assets[0]
    expect(asset).toBeTruthy()
    const wo = createEntity(
      store,
      'maintenanceWos',
      {
        assetId: asset.id,
        title: 'Inspect seal',
        priority: 'High',
        status: 'Open',
      },
      admin,
    )
    expect(wo.title).toBe('Inspect seal')
    expect(store.maintenanceWos.some((w) => w.id === wo.id)).toBe(true)
  })

  it('persists wine attrs on product create and update in memory', () => {
    const store = useStore()
    const admin = store.users.find((u) => u.role === 'admin')!
    const created = createEntity(
      store,
      'products',
      {
        sku: 'SW-MEM-750',
        name: 'Memory Red',
        family: 'wine',
        itemType: 'finished_good',
        uom: 'btl',
        fillMl: 750,
        brand: 'Summit Reserve Wine',
        vintage: '2025',
        origin: 'Dodoma',
        abv: 12.5,
        status: 'draft',
      },
      admin,
    )
    expect(created.brand).toBe('Summit Reserve Wine')
    expect(created.vintage).toBe('2025')
    expect(created.origin).toBe('Dodoma')
    expect(created.abv).toBe(12.5)

    const updated = updateEntity(store, 'products', created.id, { vintage: '2026', abv: 13.2 }, admin)
    expect(updated.vintage).toBe('2026')
    expect(updated.abv).toBe(13.2)
    expect(store.products.find((p) => p.id === created.id)?.origin).toBe('Dodoma')
  })
})
