import { z } from 'zod'
import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { newId, postEvent } from '../../utils/posting'
import { rejectIfOpsBlocked } from '../../utils/day-close-gate'

const schema = z.object({
  workOrderId: z.string().min(1),
  tankId: z.string().min(1),
  actualLitres: z.number().positive(),
  idempotencyKey: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'production.execute')
  const body = schema.parse(await readBody(event))
  const store = useStore()
  rejectIfOpsBlocked(store, user, 'workOrder')

  const existingId = store.idempotency[body.idempotencyKey]
  if (existingId) {
    const lot = store.finishedLots.find((l) => l.id === existingId)
    return { workOrder: store.workOrders.find((w) => w.id === body.workOrderId), finishedLot: lot, reused: true }
  }

  const wo = store.workOrders.find((w) => w.id === body.workOrderId)
  if (!wo) throw createError({ statusCode: 404, statusMessage: 'Work order not found' })

  const tank = store.tanks.find((t) => t.id === body.tankId)
  if (!tank) throw createError({ statusCode: 404, statusMessage: 'Tank not found' })
  if (body.actualLitres > tank.contentsL) {
    throw createError({ statusCode: 400, statusMessage: 'Insufficient tank contents' })
  }

  const product = store.products.find((p) => p.id === wo.productId)
  if (!product) throw createError({ statusCode: 400, statusMessage: 'Product not found' })

  tank.contentsL -= body.actualLitres
  const fillMl = product.fillMl || 750
  const bottles = Math.floor((body.actualLitres * 1000) / fillMl)

  const finishedLot = {
    id: newId('FL'),
    workOrderId: wo.id,
    productId: wo.productId,
    bottles,
    qcStatus: 'QC Hold',
    quantities: {
      physical: bottles,
      eligible: 0,
      reserved: 0,
      available: 0,
      rejected: 0,
      inTransit: 0,
    },
  }

  store.finishedLots.unshift(finishedLot)
  store.inspections.unshift({
    id: newId('INS'),
    lotId: finishedLot.id,
    lotType: 'finished',
    status: 'Pending',
  })

  wo.status = 'Complete'
  wo.outputBottles = (wo.outputBottles || 0) + bottles
  wo.heldBottles = (wo.heldBottles || 0) + bottles

  postEvent(user, {
    type: 'ProductionExecuted',
    sourceType: 'WorkOrder',
    sourceId: wo.id,
    idempotencyKey: body.idempotencyKey,
    payload: { actualLitres: body.actualLitres, finishedLotId: finishedLot.id, bottles },
  })

  store.idempotency[body.idempotencyKey] = finishedLot.id

  await persistStore()
  return { workOrder: wo, finishedLot, reused: false }
})
