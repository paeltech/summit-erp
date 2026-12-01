import { beforeEach, describe, expect, it } from 'vitest'
import { resetStore, useStore } from '../server/domain/store'
import {
  aggregateFinishedStock,
  aggregateMaterialStock,
  materialsConsumedForFinishedLot,
} from '../server/domain/inventory-lineage'

describe('inventory FG ↔ materials lineage', () => {
  beforeEach(() => {
    resetStore()
  })

  it('links finished lots to BOM materials consumed on the work order', () => {
    const store = useStore()
    const fl = store.finishedLots.find((l) => l.id === 'FL-2610-01')
    expect(fl).toBeTruthy()
    const materials = materialsConsumedForFinishedLot(store, fl!)
    expect(materials.length).toBeGreaterThanOrEqual(4)
    expect(materials.some((m) => m.productId === 'm-bulk-red')).toBe(true)
    expect(materials.some((m) => m.productId === 'm-bottle-750' && m.lotId === 'IL-PKG-BTL-01')).toBe(true)
    expect(materials.every((m) => m.sku && m.uom)).toBe(true)
  })

  it('aggregates FG on-hand with produced-from summaries', () => {
    const store = useStore()
    const rows = aggregateFinishedStock(store, store.finishedLots)
    expect(rows.length).toBeGreaterThanOrEqual(2)
    const red = rows.find((r) => r.productId === 'p-red')
    expect(red?.available).toBeGreaterThan(0)
    expect(red?.materialCount).toBeGreaterThanOrEqual(4)
    expect(red?.materialsSummary).toMatch(/RAW-BULK-RED|PKG-BTL/)
  })

  it('aggregates material on-hand with used-in FG linkage', () => {
    const store = useStore()
    const rows = aggregateMaterialStock(store, store.incomingLots)
    expect(rows.some((r) => r.productId === 'm-bottle-750')).toBe(true)
    expect(rows.some((r) => r.productId === 'm-sugar' && r.available > 0)).toBe(true)
    const bottles = rows.find((r) => r.productId === 'm-bottle-750')
    expect(bottles?.usedInFg).toMatch(/SW-/)
    expect(rows.every((r) => r.itemType !== 'finished_good')).toBe(true)
  })
})
