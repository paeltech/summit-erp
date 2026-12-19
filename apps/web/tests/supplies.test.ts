import { describe, expect, it } from 'vitest'
import { createSeedStore } from '../server/domain/seed'
import { supplierSupplies } from '../server/domain/supplies'

describe('supplier supplies', () => {
  it('summarizes products from purchase history and keeps the full list', () => {
    const store = createSeedStore()
    const pack = supplierSupplies(store, 'sup-pack')
    expect(pack.supplies.length).toBeGreaterThan(2)
    expect(pack.suppliesSummary).toMatch(/bottle|label|carton/i)
    expect(pack.supplies.join(' ')).toMatch(/bottle/i)
    expect(pack.supplies.join(' ')).toMatch(/label/i)
    expect(pack.suppliesSummary.length).toBeLessThan(pack.supplies.join(', ').length)

    const cork = supplierSupplies(store, 'sup-cork')
    expect(cork.suppliesSummary.toLowerCase()).toMatch(/cork/)

    const sugar = supplierSupplies(store, 'sup-sugar')
    expect(sugar.suppliesSummary.toLowerCase()).toMatch(/sugar/)

    const wine = supplierSupplies(store, 'sup-dodoma')
    expect(wine.suppliesSummary.toLowerCase()).toMatch(/bulk|wine|red|white/)
  })

  it('does not invent a supplier date', () => {
    const store = createSeedStore()
    const supplier = store.suppliers.find((row) => row.id === 'sup-pack') as Record<string, unknown>
    expect(supplier.createdAt).toBeUndefined()
    expect(supplier.approvedAt).toBeUndefined()
  })
})
