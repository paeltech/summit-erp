import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { postEvent } from '../../utils/posting'
import { z } from 'zod'

const schema = z.object({
  salesOrderId: z.string(),
  lotId: z.string().optional(),
  cases: z.number().int().positive().optional(),
  idempotencyKey: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'fulfillment.write')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const existing = store.idempotency[body.idempotencyKey]
  if (existing) {
    const order = store.salesOrders.find((so) => so.id === existing)
    return { salesOrder: order, reused: true }
  }

  const order = store.salesOrders.find((so) => so.id === body.salesOrderId)
  if (!order) throw createError({ statusCode: 404, statusMessage: 'Sales order not found' })
  if (!['Approved', 'Reserved'].includes(order.status)) {
    throw createError({ statusCode: 400, statusMessage: 'Sales order is not available for picking' })
  }

  const cases = body.cases ?? order.lines.reduce((s, l) => s + l.cases, 0)
  if (cases <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Order has no cases to pick' })
  }

  const primaryProduct = store.products.find((p) => p.id === order.lines[0]?.productId)
  const bottlesPerCase = primaryProduct?.bottlesPerCase || 12
  const bottlesNeeded = cases * bottlesPerCase

  const eligibleLots = store.finishedLots.filter(
    (l) => l.qcStatus === 'Released' && l.quantities.available > 0,
  )
  if (!eligibleLots.length) {
    throw createError({
      statusCode: 400,
      statusMessage: 'No released finished lots with available quantity — release production output first',
    })
  }

  const lot = body.lotId
    ? eligibleLots.find((l) => l.id === body.lotId)
    : eligibleLots.find((l) => l.productId === order.lines[0]?.productId) || eligibleLots[0]

  if (!lot) {
    throw createError({ statusCode: 400, statusMessage: 'Selected lot is not available for picking' })
  }

  if (lot.quantities.available < bottlesNeeded) {
    throw createError({
      statusCode: 400,
      statusMessage: `Insufficient available bottles on lot ${lot.id} (need ${bottlesNeeded})`,
    })
  }

  lot.quantities.available -= bottlesNeeded
  lot.quantities.reserved += bottlesNeeded
  order.reservedLotId = lot.id
  order.status = 'Picked'

  store.idempotency[body.idempotencyKey] = order.id

  postEvent(user, {
    type: 'PickConfirmed',
    sourceType: 'SalesOrder',
    sourceId: order.id,
    idempotencyKey: body.idempotencyKey,
    payload: { lotId: lot.id, cases, bottles: bottlesNeeded },
  })

  await persistStore()
  return { salesOrder: order, lot, cases, bottles: bottlesNeeded, reused: false }
})
