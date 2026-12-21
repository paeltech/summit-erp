import { beforeEach, describe, expect, it } from 'vitest'
import { createWorkOrder, listCreateableProducts, scaleBomForTarget } from '../server/domain/work-orders'
import { workOrderDate } from '../server/domain/dates'
import { workOrderCloseLabel } from '../server/domain/day-close'
import { assertOpsAllowed, openDayCloseSession } from '../server/domain/day-close'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('work order create domain', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
    useStore().dayCloseSessions = []
  })

  it('creates a Draft work order from an approved definition, product description, and BOM measures', () => {
    const store = useStore()
    const actor = store.users.find((u) => u.role === 'production_manager')!
    const before = store.workOrders.length

    const created = createWorkOrder(store, actor, {
      productId: 'p-red',
      definitionId: 'WD-RED-1',
      targetQty: 3000,
    })

    expect(store.workOrders).toHaveLength(before + 1)
    expect(created.id).toMatch(/^WO-/)
    expect(created.status).toBe('Draft')
    expect(created.productId).toBe('p-red')
    expect(created.definitionId).toBe('WD-RED-1')
    expect(created.definitionVersion).toBe(1)
    expect(created.targetLitres).toBe(3000)
    expect(created.description).toBe('Summit Reserve Wine – Red Blend')
    expect(created.uom).toBe('L')
    expect(created.createdAt).toBeTruthy()
    expect(workOrderDate(store, created.id)).toBe(created.createdAt)

    const bulk = created.inputs?.find((row) => row.productId === 'm-bulk-red')
    const bottles = created.inputs?.find((row) => row.productId === 'm-bottle-750')
    expect(bulk).toMatchObject({ plannedQty: 3060, uom: 'L' })
    expect(bottles).toMatchObject({ plannedQty: 4000, uom: 'ea' })
    expect(created.outputs?.find((row) => row.productId === 'p-red')).toMatchObject({ plannedQty: 3000, uom: 'L' })
    expect(created.outputs?.find((row) => row.productId === 'p-lees')).toMatchObject({ plannedQty: 45, uom: 'L' })

    expect(store.journal[0]?.type).toBe('WorkOrderCreated')
    expect(store.journal[0]?.sourceId).toBe(created.id)
    expect(workOrderCloseLabel(store, created)).toContain('Summit Reserve Wine – Red Blend')
    expect(workOrderCloseLabel(store, created)).toContain('3000 L')
  })

  it('uses an operator-supplied description when provided', () => {
    const store = useStore()
    const actor = store.users.find((u) => u.role === 'admin')!
    const created = createWorkOrder(store, actor, {
      productId: 'p-juice',
      definitionId: 'WD-JUICE-1',
      targetQty: 1000,
      description: 'Mango juice fill for hotel pack',
    })
    expect(created.description).toBe('Mango juice fill for hotel pack')
    expect(created.inputs?.find((row) => row.productId === 'm-sugar')).toMatchObject({ plannedQty: 50, uom: 'kg' })
    expect(created.inputs?.find((row) => row.productId === 'm-bottle-750')).toMatchObject({ plannedQty: 2000, uom: 'ea' })
  })

  it('rejects raw materials, unapproved products, mismatched definitions, and non-positive targets', () => {
    const store = useStore()
    const actor = store.users.find((u) => u.role === 'production_manager')!

    expect(() =>
      createWorkOrder(store, actor, { productId: 'm-sugar', definitionId: 'WD-JUICE-1', targetQty: 100 }),
    ).toThrow(/finished good/i)
    expect(() =>
      createWorkOrder(store, actor, { productId: 'p-noir', definitionId: 'WD-RED-1', targetQty: 100 }),
    ).toThrow(/approved/i)
    expect(() =>
      createWorkOrder(store, actor, { productId: 'p-red', definitionId: 'WD-JUICE-1', targetQty: 100 }),
    ).toThrow(/definition/i)
    expect(() =>
      createWorkOrder(store, actor, { productId: 'p-red', definitionId: 'WD-RED-1', targetQty: 0 }),
    ).toThrow(/target/i)
  })

  it('lists only approved finished goods that have an approved definition', () => {
    const store = useStore()
    const ids = listCreateableProducts(store).map((row) => row.id)
    expect(ids).toContain('p-red')
    expect(ids).toContain('p-juice')
    expect(ids).not.toContain('p-noir')
    expect(ids).not.toContain('m-sugar')
    const red = listCreateableProducts(store).find((row) => row.id === 'p-red')
    expect(red).toMatchObject({
      name: 'Summit Reserve Wine – Red Blend',
      sku: 'SW-RED-750',
      brand: 'Summit Reserve Wine',
      uom: 'L',
    })
  })

  it('scales packaging counts and bulk litres from the definition', () => {
    const store = useStore()
    const definition = store.workDefinitions.find((row) => row.id === 'WD-RED-1')!
    const scaled = scaleBomForTarget(definition, 1500)
    expect(scaled.inputs.find((row) => row.productId === 'm-bulk-red')?.plannedQty).toBe(1530)
    expect(scaled.inputs.find((row) => row.productId === 'm-bottle-750')?.plannedQty).toBe(2000)
    expect(scaled.outputs.find((row) => row.productId === 'p-lees')?.plannedQty).toBe(22.5)
  })

  it('blocks create while the actor prior close unit is incomplete', () => {
    const store = useStore()
    const actor = store.users.find((u) => u.id === 'u-prod')!
    const prior = openDayCloseSession(store, actor, new Date('2026-12-18T10:00:00.000Z'))
    prior.status = 'open'
    expect(() => assertOpsAllowed(store, actor, 'workOrder', new Date('2026-12-19T10:00:00.000Z'))).toThrow(
      /close|incomplete|prior/i,
    )
  })
})
