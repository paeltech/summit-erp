import type { ErpStore } from './types'

/** Prefer the row unit, then the product master. Do not invent a unit from the product name. */
export function resolveItemUom(store: ErpStore, productId: string | undefined, explicit?: string | null) {
  if (explicit) return explicit
  if (!productId) return ''
  return store.products.find((row) => row.id === productId)?.uom || ''
}

export function productIdForTrip(store: ErpStore, tripId: string | undefined) {
  const trip = store.trips.find((row) => row.id === tripId)
  if (!trip) return undefined
  return store.purchaseOrders.find((row) => row.id === trip.purchaseOrderId)?.productId
}
