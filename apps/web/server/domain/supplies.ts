import type { ErpStore, Product } from './types'

function productName(store: ErpStore, productId: string) {
  return store.products.find((row) => row.id === productId)?.name || productId
}

function shortSupplyLabel(product: Product | undefined, fallback: string) {
  if (!product) return fallback
  if (product.family === 'bottles') return 'bottles'
  if (product.family === 'closures') return 'corks'
  if (product.family === 'labels') return 'labels'
  if (product.family === 'cartons') return 'cartons'
  if (product.family === 'ingredients' || /sugar/i.test(product.name)) return 'sugar'
  if (product.family === 'wine' || product.itemType === 'raw_material') return 'bulk wine'
  return product.name
}

function collectProductIds(store: ErpStore, supplierId: string) {
  const ids = new Set<string>()
  for (const po of store.purchaseOrders.filter((row) => row.supplierId === supplierId)) {
    if (po.productId) ids.add(po.productId)
    for (const line of po.lines || []) ids.add(line.productId)
  }
  for (const req of store.requisitions.filter((row) => row.supplierId === supplierId)) {
    if (req.productId) ids.add(req.productId)
    for (const line of req.lines || []) ids.add(line.productId)
  }
  for (const trip of store.trips.filter((row) => row.supplierId === supplierId)) {
    const po = store.purchaseOrders.find((row) => row.id === trip.purchaseOrderId)
    if (po?.productId) ids.add(po.productId)
    for (const receipt of store.receipts.filter((row) => row.tripId === trip.id)) {
      const lot = store.incomingLots.find((row) => row.id === receipt.incomingLotId)
      if (lot?.productId) ids.add(lot.productId)
    }
  }
  return [...ids]
}

export function supplierSupplies(store: ErpStore, supplierId: string) {
  const productIds = collectProductIds(store, supplierId)
  const supplies = productIds.map((id) => productName(store, id))
  const labels = [
    ...new Set(
      productIds.map((id) => shortSupplyLabel(store.products.find((row) => row.id === id), productName(store, id))),
    ),
  ]
  const preview = labels.slice(0, 2)
  const extra = labels.length - preview.length
  const suppliesSummary = extra > 0 ? `${preview.join(', ')} +${extra}` : preview.join(', ')
  return {
    supplies,
    suppliesSummary: suppliesSummary || '—',
    suppliesTruncated: extra > 0 || supplies.join(', ') !== suppliesSummary,
  }
}

export function supplierStoredDate(supplier: Record<string, unknown>) {
  const created = String(supplier.createdAt || '').trim()
  const approved = String(supplier.approvedAt || '').trim()
  return created || approved || ''
}
