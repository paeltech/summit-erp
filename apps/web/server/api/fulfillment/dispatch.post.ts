import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { newId, postEvent } from '../../utils/posting'
import { z } from 'zod'

const schema = z.object({
  salesOrderId: z.string(),
  podSigned: z.boolean().optional(),
  idempotencyKey: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'fulfillment.write')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const existingKey = store.idempotency[body.idempotencyKey]
  if (existingKey) {
    const shipment = store.shipments.find((s) => s.id === existingKey)
    return { shipment, reused: true }
  }

  const order = store.salesOrders.find((so) => so.id === body.salesOrderId)
  if (!order) throw createError({ statusCode: 404, statusMessage: 'Sales order not found' })
  if (order.status !== 'Picked') {
    throw createError({ statusCode: 400, statusMessage: 'Order must be picked before dispatch' })
  }

  const cases = order.lines.reduce((s, l) => s + l.cases, 0)
  const primaryProduct = store.products.find((p) => p.id === order.lines[0]?.productId)
  const bottles = cases * (primaryProduct?.bottlesPerCase || 12)
  const shipmentId = newId('SHP')
  const shipment = {
    id: shipmentId,
    salesOrderId: order.id,
    status: body.podSigned ? 'Delivered' : 'In transit',
    cases,
    podSigned: body.podSigned ?? false,
  }

  if (order.reservedLotId) {
    const lot = store.finishedLots.find((l) => l.id === order.reservedLotId)
    if (lot) {
      lot.quantities.reserved = Math.max(0, lot.quantities.reserved - bottles)
      lot.quantities.physical = Math.max(0, lot.quantities.physical - bottles)
      lot.quantities.eligible = Math.max(0, lot.quantities.eligible - bottles)
    }
  }

  order.status = body.podSigned ? 'Delivered' : 'Dispatched'
  store.shipments.unshift(shipment)
  store.idempotency[body.idempotencyKey] = shipmentId

  postEvent(user, {
    type: 'ShipmentDispatched',
    sourceType: 'Shipment',
    sourceId: shipmentId,
    idempotencyKey: body.idempotencyKey,
    payload: { salesOrderId: order.id, cases, podSigned: shipment.podSigned },
  })

  await persistStore()
  return { shipment, salesOrder: order, reused: false }
})
