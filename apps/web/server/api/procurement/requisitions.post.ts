import { z } from 'zod'
import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { newId, postEvent } from '../../utils/posting'

const schema = z.object({
  supplierId: z.string().min(1),
  productId: z.string().min(1),
  plannedLitres: z.number().positive().optional(),
  plannedQty: z.number().positive().optional(),
  idempotencyKey: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'procurement.write')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const existingId = store.idempotency[body.idempotencyKey]
  if (existingId) {
    return { requisition: store.requisitions.find((r) => r.id === existingId), reused: true }
  }

  if (!store.suppliers.some((s) => s.id === body.supplierId)) {
    throw createError({ statusCode: 400, statusMessage: 'Supplier not found' })
  }
  const product = store.products.find((p) => p.id === body.productId)
  if (!product) {
    throw createError({ statusCode: 400, statusMessage: 'Product not found' })
  }

  const plannedQty = body.plannedQty ?? body.plannedLitres
  if (plannedQty == null) {
    throw createError({ statusCode: 400, statusMessage: 'plannedQty is required' })
  }

  const requisition = {
    id: newId('REQ'),
    supplierId: body.supplierId,
    productId: body.productId,
    plannedQty,
    plannedLitres: product.uom === 'L' ? plannedQty : undefined,
    uom: product.uom,
    status: 'Draft',
    requestedBy: user.id,
    createdAt: new Date().toISOString(),
  }
  store.requisitions.unshift(requisition)
  store.idempotency[body.idempotencyKey] = requisition.id

  postEvent(user, {
    type: 'RequisitionCreated',
    sourceType: 'Requisition',
    sourceId: requisition.id,
    idempotencyKey: body.idempotencyKey,
    payload: { plannedQty, uom: product.uom, supplierId: body.supplierId, productId: body.productId },
  })

  await persistStore()
  return { requisition, reused: false }
})
