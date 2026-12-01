import { z } from 'zod'
import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { postEvent } from '../../utils/posting'
import type { IncomingLot, FinishedLot } from '../../domain/types'

const schema = z.object({
  inspectionId: z.string().min(1),
  disposition: z.enum(['Released', 'Rejected', 'Held', 'Rework']),
  scopedQty: z.number().nonnegative(),
  results: z.record(z.union([z.number(), z.string()])).optional(),
  idempotencyKey: z.string().min(1),
})

function getLot(store: ReturnType<typeof useStore>, lotId: string, lotType: 'incoming' | 'finished') {
  if (lotType === 'incoming') return store.incomingLots.find((l) => l.id === lotId)
  return store.finishedLots.find((l) => l.id === lotId)
}

function applyDisposition(
  lot: IncomingLot | FinishedLot,
  disposition: string,
  scopedQty: number,
) {
  if (scopedQty > lot.quantities.physical) {
    throw createError({ statusCode: 400, statusMessage: 'Scoped quantity cannot exceed physical quantity' })
  }

  if (disposition === 'Released') {
    lot.quantities.eligible = scopedQty
    lot.quantities.available = Math.max(0, scopedQty - lot.quantities.reserved)
    lot.qcStatus = scopedQty >= lot.quantities.physical ? 'Released' : 'Partially Released'
  } else if (disposition === 'Rejected') {
    lot.quantities.rejected = scopedQty
    lot.quantities.eligible = 0
    lot.quantities.available = 0
    lot.qcStatus = 'Rejected'
  } else if (disposition === 'Held' || disposition === 'Rework') {
    lot.quantities.eligible = 0
    lot.quantities.available = 0
    lot.qcStatus = 'QC Hold'
  }
}

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'quality.disposition')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const existing = store.idempotency[body.idempotencyKey]
  if (existing) {
    const inspection = store.inspections.find((i) => i.id === existing)
    return { inspection, reused: true }
  }

  const inspection = store.inspections.find((i) => i.id === body.inspectionId)
  if (!inspection) throw createError({ statusCode: 404, statusMessage: 'Inspection not found' })

  const lot = getLot(store, inspection.lotId, inspection.lotType)
  if (!lot) throw createError({ statusCode: 404, statusMessage: 'Lot not found' })

  inspection.results = body.results
  inspection.disposition = body.disposition
  inspection.scopedQty = body.scopedQty
  inspection.status = 'Complete'

  applyDisposition(lot, body.disposition, body.scopedQty)

  postEvent(user, {
    type: 'QualityDisposition',
    sourceType: 'Inspection',
    sourceId: inspection.id,
    idempotencyKey: body.idempotencyKey,
    payload: {
      lotId: inspection.lotId,
      disposition: body.disposition,
      scopedQty: body.scopedQty,
      eligible: lot.quantities.eligible,
      available: lot.quantities.available,
    },
  })

  await persistStore()
  return { inspection, lot, reused: false }
})
