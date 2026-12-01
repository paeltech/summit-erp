import { z } from 'zod'
import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { newId, postEvent } from '../../utils/posting'

const schema = z.object({
  purchaseOrderId: z.string().min(1),
  vehicle: z.string().min(1),
  driver: z.string().min(1),
  plannedLitres: z.number().positive().optional(),
  plannedQty: z.number().positive().optional(),
  eta: z.string().min(1),
  idempotencyKey: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'procurement.write')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const existingId = store.idempotency[body.idempotencyKey]
  if (existingId) {
    return { trip: store.trips.find((t) => t.id === existingId), reused: true }
  }

  const po = store.purchaseOrders.find((p) => p.id === body.purchaseOrderId)
  if (!po) throw createError({ statusCode: 404, statusMessage: 'Purchase order not found' })
  if (po.status === 'Closed') {
    throw createError({ statusCode: 400, statusMessage: 'Purchase order is closed' })
  }

  const product = store.products.find((p) => p.id === po.productId)
  const plannedQty = body.plannedQty ?? body.plannedLitres
  if (plannedQty == null) {
    throw createError({ statusCode: 400, statusMessage: 'plannedQty is required' })
  }
  const uom = po.uom || product?.uom || 'L'

  const trip = {
    id: newId('TRP'),
    purchaseOrderId: po.id,
    supplierId: po.supplierId,
    vehicle: body.vehicle,
    driver: body.driver,
    plannedQty,
    plannedLitres: uom === 'L' ? plannedQty : undefined,
    uom,
    eta: body.eta,
    status: 'Scheduled',
  }
  store.trips.unshift(trip)
  store.idempotency[body.idempotencyKey] = trip.id

  postEvent(user, {
    type: 'TripScheduled',
    sourceType: 'InboundTrip',
    sourceId: trip.id,
    idempotencyKey: body.idempotencyKey,
    payload: { purchaseOrderId: po.id, plannedQty, uom, eta: body.eta },
  })

  await persistStore()
  return { trip, reused: false }
})
