import type { ErpStore, FinishedLot, IncomingLot, WorkOrder } from './types'

export type ConsumedMaterial = {
  productId: string
  product: string
  sku: string
  itemType: string
  plannedQty: number
  actualQty: number | null
  uom: string
  lotId?: string
  onHandAvailable?: number
}

export type FinishedStockRow = {
  productId: string
  sku: string
  product: string
  lots: number
  bottles: number
  available: number
  reserved: number
  physical: number
  uom: string
  materialsSummary: string
  materialCount: number
  href: string
}

export type MaterialStockRow = {
  productId: string
  sku: string
  product: string
  itemType: string
  uom: string
  measure?: string
  lots: number
  physical: number
  available: number
  reserved: number
  usedInFg: string
}

function productMeta(store: ErpStore, productId: string) {
  const p = store.products.find((x) => x.id === productId)
  return {
    product: p?.name || productId,
    sku: p?.sku || productId,
    itemType: p?.itemType || 'raw_material',
    uom: p?.uom || '',
  }
}

function workOrderForLot(store: ErpStore, lot: FinishedLot): WorkOrder | undefined {
  return store.workOrders.find((w) => w.id === lot.workOrderId)
}

/** Materials consumed (or planned) to produce a finished lot, via its work order / BOM. */
export function materialsConsumedForFinishedLot(store: ErpStore, lot: FinishedLot): ConsumedMaterial[] {
  const wo = workOrderForLot(store, lot)
  const definition = store.workDefinitions.find((d) => d.id === (wo?.definitionId || ''))
  const onHandByProduct = new Map<string, number>()
  for (const il of store.incomingLots) {
    onHandByProduct.set(il.productId, (onHandByProduct.get(il.productId) || 0) + (il.quantities.available || 0))
  }

  if (wo?.inputs?.length) {
    return wo.inputs.map((i) => {
      const meta = productMeta(store, i.productId)
      return {
        productId: i.productId,
        product: meta.product,
        sku: meta.sku,
        itemType: meta.itemType,
        plannedQty: i.plannedQty,
        actualQty: i.actualQty ?? null,
        uom: i.uom || meta.uom,
        lotId: i.lotId,
        onHandAvailable: onHandByProduct.get(i.productId) || 0,
      }
    })
  }

  if (!definition?.inputs?.length) return []

  const outputBase = wo?.targetLitres || lot.bottles
  return definition.inputs.map((i) => {
    const meta = productMeta(store, i.productId)
    const planned = Math.round(i.qtyPerOutput * outputBase * 1000) / 1000
    return {
      productId: i.productId,
      product: meta.product,
      sku: meta.sku,
      itemType: meta.itemType,
      plannedQty: planned,
      actualQty: null,
      uom: i.uom || meta.uom,
      onHandAvailable: onHandByProduct.get(i.productId) || 0,
    }
  })
}

export function summarizeMaterials(materials: ConsumedMaterial[], limit = 3): string {
  if (!materials.length) return '—'
  const parts = materials.slice(0, limit).map((m) => {
    const qty = m.actualQty ?? m.plannedQty
    return `${m.sku} ${qty} ${m.uom}`
  })
  const extra = materials.length > limit ? ` +${materials.length - limit}` : ''
  return `${parts.join(' · ')}${extra}`
}

/** Aggregate finished-good on-hand by SKU, with BOM consumption summary. */
export function aggregateFinishedStock(store: ErpStore, lots: FinishedLot[]): FinishedStockRow[] {
  const byProduct = new Map<string, FinishedLot[]>()
  for (const lot of lots) {
    const list = byProduct.get(lot.productId) || []
    list.push(lot)
    byProduct.set(lot.productId, list)
  }

  const rows: FinishedStockRow[] = []
  for (const [productId, productLots] of byProduct) {
    const meta = productMeta(store, productId)
    const materials = materialsConsumedForFinishedLot(store, productLots[0]!)
    rows.push({
      productId,
      sku: meta.sku,
      product: meta.product,
      lots: productLots.length,
      bottles: productLots.reduce((s, l) => s + l.bottles, 0),
      available: productLots.reduce((s, l) => s + l.quantities.available, 0),
      reserved: productLots.reduce((s, l) => s + l.quantities.reserved, 0),
      physical: productLots.reduce((s, l) => s + l.quantities.physical, 0),
      uom: meta.uom,
      materialsSummary: summarizeMaterials(materials),
      materialCount: materials.length,
      href: `/make-and-trace/inventory/products/${productId}`,
    })
  }

  return rows.sort((a, b) => b.available - a.available || a.sku.localeCompare(b.sku))
}

/** Aggregate raw/packaging on-hand from incoming lots, noting which FGs consume them. */
export function aggregateMaterialStock(store: ErpStore, lots: IncomingLot[]): MaterialStockRow[] {
  const byProduct = new Map<string, IncomingLot[]>()
  for (const lot of lots) {
    const product = store.products.find((p) => p.id === lot.productId)
    // Include raw materials, packaging, and any non-FG stock sitting in incoming lots.
    if (product?.itemType === 'finished_good') continue
    const list = byProduct.get(lot.productId) || []
    list.push(lot)
    byProduct.set(lot.productId, list)
  }

  const usedIn = new Map<string, Set<string>>()
  for (const wo of store.workOrders) {
    const fg = productMeta(store, wo.productId).sku
    for (const input of wo.inputs || []) {
      const set = usedIn.get(input.productId) || new Set()
      set.add(fg)
      usedIn.set(input.productId, set)
    }
  }
  for (const def of store.workDefinitions) {
    const fg = productMeta(store, def.productId).sku
    for (const input of def.inputs) {
      const set = usedIn.get(input.productId) || new Set()
      set.add(fg)
      usedIn.set(input.productId, set)
    }
  }

  const rows: MaterialStockRow[] = []
  for (const [productId, productLots] of byProduct) {
    const meta = productMeta(store, productId)
    const fgs = [...(usedIn.get(productId) || [])].sort()
    rows.push({
      productId,
      sku: meta.sku,
      product: meta.product,
      itemType: meta.itemType,
      uom: meta.uom || (productLots[0] ? inferUom(store, productId, productLots[0]!) : ''),
      lots: productLots.length,
      physical: productLots.reduce((s, l) => s + l.quantities.physical, 0),
      available: productLots.reduce((s, l) => s + l.quantities.available, 0),
      reserved: productLots.reduce((s, l) => s + l.quantities.reserved, 0),
      usedInFg: fgs.length ? fgs.join(', ') : '—',
    })
  }

  return rows.sort((a, b) => b.available - a.available || a.sku.localeCompare(b.sku))
}

function inferUom(store: ErpStore, productId: string, lot: IncomingLot): string {
  const p = store.products.find((x) => x.id === productId)
  if (p?.uom) return p.uom
  return ''
}
