import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { newId, postEvent } from '../../utils/posting'
import { z } from 'zod'

const schema = z.object({
  tripId: z.string(),
  supplierLot: z.string().min(1),
  dispatchedLitres: z.number().positive().optional(),
  measuredLitres: z.number().positive().optional(),
  dispatchedQty: z.number().positive().optional(),
  measuredQty: z.number().positive().optional(),
  evidence: z.string().optional(),
  idempotencyKey: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'receiving.post')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const existing = store.idempotency[body.idempotencyKey]
  if (existing) {
    return { receipt: store.receipts.find((r) => r.id === existing), reused: true }
  }

  const trip = store.trips.find((t) => t.id === body.tripId)
  if (!trip) throw createError({ statusCode: 404, statusMessage: 'Trip not found' })
  const po = store.purchaseOrders.find((p) => p.id === trip.purchaseOrderId)
  if (!po) throw createError({ statusCode: 400, statusMessage: 'Purchase order missing' })
  const product = store.products.find((p) => p.id === po.productId)
  const uom = trip.uom || po.uom || product?.uom || 'L'

  const dispatched = body.dispatchedQty ?? body.dispatchedLitres
  const measured = body.measuredQty ?? body.measuredLitres
  if (dispatched == null || measured == null) {
    throw createError({ statusCode: 400, statusMessage: 'dispatchedQty and measuredQty are required' })
  }

  const variance = measured - dispatched
  const lotId = newId('IL')
  const receiptId = newId('GRN')

  const lot = {
    id: lotId,
    receiptId,
    productId: po.productId,
    litres: measured,
    qcStatus: 'QC Hold',
    quantities: {
      physical: measured,
      eligible: 0,
      reserved: 0,
      available: 0,
      rejected: 0,
      inTransit: 0,
    },
  }
  const receipt = {
    id: receiptId,
    tripId: trip.id,
    supplierLot: body.supplierLot,
    dispatchedQty: dispatched,
    measuredQty: measured,
    varianceQty: variance,
    dispatchedLitres: uom === 'L' ? dispatched : undefined,
    measuredLitres: uom === 'L' ? measured : undefined,
    varianceLitres: uom === 'L' ? variance : undefined,
    uom,
    status: 'Posted',
    incomingLotId: lotId,
    evidence: body.evidence,
    postedAt: new Date().toISOString(),
  }

  store.incomingLots.unshift(lot)
  store.receipts.unshift(receipt)
  store.inspections.unshift({
    id: newId('INS'),
    lotId,
    lotType: 'incoming',
    status: 'Pending',
  })
  trip.status = 'Received'
  store.idempotency[body.idempotencyKey] = receiptId

  postEvent(user, {
    type: 'ReceiptPosted',
    sourceType: 'GoodsReceipt',
    sourceId: receiptId,
    idempotencyKey: body.idempotencyKey,
    payload: {
      measuredQty: measured,
      varianceQty: variance,
      uom,
      incomingLotId: lotId,
      qcStatus: 'QC Hold',
    },
  })

  await persistStore()
  return { receipt, lot, reused: false }
})
