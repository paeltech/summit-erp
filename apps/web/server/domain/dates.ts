import type { ErpStore, GoodsReceipt, PurchaseOrder, Requisition, Trip } from './types'

export function firstDate(...values: Array<string | undefined | null>) {
  for (const value of values) {
    const raw = String(value || '').trim()
    if (raw) return raw
  }
  return ''
}

export function eventDate(store: ErpStore, sourceId: string | undefined) {
  if (!sourceId) return ''
  return store.journal.find((row) => row.sourceId === sourceId)?.at || ''
}

export function requisitionDate(store: ErpStore, row: Requisition) {
  return firstDate(row.createdAt, eventDate(store, row.id))
}

export function purchaseOrderDate(store: ErpStore, row: PurchaseOrder) {
  const requisition = row.requisitionId ? store.requisitions.find((item) => item.id === row.requisitionId) : undefined
  return firstDate(row.createdAt, requisition?.createdAt, eventDate(store, row.id))
}

export function tripDate(store: ErpStore, row: Trip) {
  const po = store.purchaseOrders.find((item) => item.id === row.purchaseOrderId)
  return firstDate(row.eta, po ? purchaseOrderDate(store, po) : '', eventDate(store, row.id))
}

export function receiptDate(store: ErpStore, receipt: GoodsReceipt) {
  const trip = store.trips.find((row) => row.id === receipt.tripId)
  return firstDate(receipt.postedAt, trip ? tripDate(store, trip) : '', eventDate(store, receipt.id))
}

export function incomingLotDate(store: ErpStore, lotId: string) {
  const lot = store.incomingLots.find((row) => row.id === lotId)
  const receipt = lot ? store.receipts.find((row) => row.id === lot.receiptId) : store.receipts.find((row) => row.incomingLotId === lotId)
  return receipt ? receiptDate(store, receipt) : eventDate(store, lotId)
}

export function workOrderDate(store: ErpStore, workOrderId: string) {
  const workOrder = store.workOrders.find((row) => row.id === workOrderId)
  return firstDate(workOrder?.closedAt, workOrder?.createdAt, eventDate(store, workOrderId))
}

export function finishedLotDate(store: ErpStore, lotId: string) {
  const lot = store.finishedLots.find((row) => row.id === lotId)
  return firstDate(eventDate(store, lotId), lot ? workOrderDate(store, lot.workOrderId) : '')
}

export function inspectionDate(store: ErpStore, inspectionId: string) {
  const inspection = store.inspections.find((row) => row.id === inspectionId)
  if (!inspection) return eventDate(store, inspectionId)
  return firstDate(
    eventDate(store, inspection.id),
    incomingLotDate(store, inspection.lotId),
    finishedLotDate(store, inspection.lotId),
  )
}

export function opportunityDate(store: ErpStore, opportunityId: string) {
  const opportunity = store.opportunities.find((row) => row.id === opportunityId)
  return firstDate(opportunity?.expectedClose, eventDate(store, opportunityId))
}

export function salesOrderDate(store: ErpStore, salesOrderId: string) {
  const order = store.salesOrders.find((row) => row.id === salesOrderId)
  return firstDate(
    eventDate(store, salesOrderId),
    order?.opportunityId ? opportunityDate(store, order.opportunityId) : '',
  )
}

export function invoiceDate(store: ErpStore, invoiceId: string) {
  const invoice = store.invoices.find((row) => row.id === invoiceId)
  return firstDate(eventDate(store, invoiceId), invoice ? salesOrderDate(store, invoice.salesOrderId) : '')
}

export function shipmentDate(store: ErpStore, shipmentId: string) {
  const shipment = store.shipments.find((row) => row.id === shipmentId)
  return firstDate(eventDate(store, shipmentId), shipment ? salesOrderDate(store, shipment.salesOrderId) : '')
}

export function maintenanceDate(store: ErpStore, workOrderId: string) {
  return eventDate(store, workOrderId)
}

export function recordDate(store: ErpStore, sourceType: string, sourceId: string) {
  if (sourceType === 'GoodsReceipt') {
    const receipt = store.receipts.find((row) => row.id === sourceId)
    return receipt ? receiptDate(store, receipt) : ''
  }
  if (sourceType === 'PurchaseOrder') {
    const po = store.purchaseOrders.find((row) => row.id === sourceId)
    return po ? purchaseOrderDate(store, po) : ''
  }
  if (sourceType === 'SalesOrder') return salesOrderDate(store, sourceId)
  return eventDate(store, sourceId)
}
