import { z } from 'zod'
import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { postEvent } from '../../utils/posting'
import { rejectIfOpsBlocked } from '../../utils/day-close-gate'

const schema = z.object({
  lotId: z.string().min(1),
  tankId: z.string().min(1),
  litres: z.number().positive(),
  idempotencyKey: z.string().min(1),
})

const eligibleStatuses = new Set(['Released', 'Partially Released'])

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'inventory.transfer')
  const body = schema.parse(await readBody(event))
  const store = useStore()
  rejectIfOpsBlocked(store, user, 'transfer')

  const existing = store.idempotency[body.idempotencyKey]
  if (existing) {
    return { tank: store.tanks.find((t) => t.id === existing), reused: true }
  }

  const lot = store.incomingLots.find((l) => l.id === body.lotId)
  if (!lot) throw createError({ statusCode: 404, statusMessage: 'Lot not found' })
  if (!eligibleStatuses.has(lot.qcStatus)) {
    throw createError({ statusCode: 400, statusMessage: 'Lot is not eligible for transfer' })
  }
  if (body.litres > lot.quantities.available) {
    throw createError({ statusCode: 400, statusMessage: 'Transfer exceeds available quantity' })
  }

  const tank = store.tanks.find((t) => t.id === body.tankId)
  if (!tank) throw createError({ statusCode: 404, statusMessage: 'Tank not found' })
  if (tank.contentsL + body.litres > tank.usableL) {
    throw createError({ statusCode: 400, statusMessage: 'Tank capacity would be exceeded' })
  }

  lot.quantities.physical -= body.litres
  lot.quantities.available -= body.litres
  lot.quantities.eligible = Math.max(0, lot.quantities.eligible - body.litres)

  tank.contentsL += body.litres
  const contrib = tank.lotContributions.find((c) => c.lotId === lot.id)
  if (contrib) contrib.litres += body.litres
  else tank.lotContributions.push({ lotId: lot.id, litres: body.litres })

  postEvent(user, {
    type: 'TankTransfer',
    sourceType: 'Tank',
    sourceId: tank.id,
    idempotencyKey: body.idempotencyKey,
    payload: { lotId: lot.id, litres: body.litres, tankContentsL: tank.contentsL },
  })

  store.idempotency[body.idempotencyKey] = tank.id

  await persistStore()
  return { lot, tank, reused: false }
})
