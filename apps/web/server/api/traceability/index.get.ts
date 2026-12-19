import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { finishedLotDate, incomingLotDate, receiptDate } from '../../domain/dates'
import { inRange, parseDashboardFilters } from '../../domain/filters'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'trace.read')
  const query = getQuery(event)
  const q = String(query.q || '').trim().toLowerCase()
  const filters = parseDashboardFilters(query as Record<string, unknown>)
  const store = useStore()
  const productName = (id: string) => store.products.find((p) => p.id === id)?.name || id

  const matches = (id: string, extra?: string[]) => {
    if (!q) return true
    const hay = [id, ...(extra || [])].join(' ').toLowerCase()
    return hay.includes(q)
  }

  const receipts = store.receipts
    .filter((r) => matches(r.id, [r.supplierLot, r.incomingLotId, r.tripId]))
    .filter((r) => inRange(receiptDate(store, r), filters.range))
    .map((r) => ({
      type: 'Goods receipt',
      id: r.id,
      detail: `${r.measuredLitres} L · lot ${r.incomingLotId}`,
      date: receiptDate(store, r),
      href: `/make-and-trace/procurement/receipts/${r.id}`,
    }))

  const lots = store.incomingLots
    .filter((l) => matches(l.id, [l.receiptId, productName(l.productId)]))
    .filter((l) => inRange(incomingLotDate(store, l.id), filters.range))
    .map((l) => ({
      type: 'Incoming lot',
      id: l.id,
      detail: `${productName(l.productId)} · ${l.qcStatus}`,
      date: incomingLotDate(store, l.id),
      href: `/make-and-trace/quality/inspections/${store.inspections.find((i) => i.lotId === l.id)?.id || ''}`,
    }))

  const finished = store.finishedLots
    .filter((l) => matches(l.id, [l.workOrderId, productName(l.productId)]))
    .filter((l) => inRange(finishedLotDate(store, l.id), filters.range))
    .map((l) => ({
      type: 'Finished lot',
      id: l.id,
      detail: `${productName(l.productId)} · ${l.bottles} bottles`,
      date: finishedLotDate(store, l.id),
      href: `/make-and-trace/traceability?q=${l.id}`,
    }))

  const results = [...receipts, ...lots, ...finished]

  let genealogy: { label: string; value: string }[] = []
  const focus = q || results[0]?.id
  if (focus) {
    const receipt = store.receipts.find((r) => r.id === focus || r.incomingLotId === focus || r.supplierLot.toLowerCase() === focus)
    const lot = store.incomingLots.find((l) => l.id === focus || l.receiptId === focus)
    const inspection = store.inspections.find((i) => i.id === focus || i.lotId === focus)
    const finishedLot = store.finishedLots.find((l) => l.id === focus || l.workOrderId === focus)

    if (receipt) {
      const trip = store.trips.find((t) => t.id === receipt.tripId)
      const po = trip ? store.purchaseOrders.find((p) => p.id === trip.purchaseOrderId) : undefined
      genealogy = [
        { label: 'Supplier lot', value: receipt.supplierLot },
        { label: 'Goods receipt', value: receipt.id },
        { label: 'Incoming lot', value: receipt.incomingLotId },
        { label: 'Trip', value: receipt.tripId },
        { label: 'Purchase order', value: po?.id || '—' },
      ]
    } else if (lot) {
      const receiptForLot = store.receipts.find((r) => r.id === lot.receiptId)
      genealogy = [
        { label: 'Incoming lot', value: lot.id },
        { label: 'Product', value: productName(lot.productId) },
        { label: 'QC status', value: lot.qcStatus },
        { label: 'Goods receipt', value: lot.receiptId },
        { label: 'Supplier lot', value: receiptForLot?.supplierLot || '—' },
      ]
    } else if (inspection) {
      const insLot = store.incomingLots.find((l) => l.id === inspection.lotId) || store.finishedLots.find((l) => l.id === inspection.lotId)
      genealogy = [
        { label: 'Inspection', value: inspection.id },
        { label: 'Lot', value: inspection.lotId },
        { label: 'Disposition', value: inspection.disposition || 'Pending' },
        { label: 'Product', value: insLot ? productName(insLot.productId) : '—' },
      ]
    } else if (finishedLot) {
      const wo = store.workOrders.find((w) => w.id === finishedLot.workOrderId)
      const materialLines = (wo?.inputs || []).map((i) => {
        const qty = i.actualQty ?? i.plannedQty
        return `${productName(i.productId)} ${qty} ${i.uom}${i.lotId ? ` (${i.lotId})` : ''}`
      })
      genealogy = [
        { label: 'Finished lot', value: finishedLot.id },
        { label: 'Work order', value: finishedLot.workOrderId },
        { label: 'Product', value: productName(finishedLot.productId) },
        { label: 'Bottles', value: String(finishedLot.bottles) },
        { label: 'Materials consumed', value: materialLines.length ? materialLines.join(' · ') : '—' },
      ]
    }
  }

  return {
    query: q,
    results,
    genealogy,
    shipments: store.shipments.map((s) => ({
      ...s,
      salesOrderId: s.salesOrderId,
    })),
  }
})