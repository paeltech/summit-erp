import { ensureStore } from '../../../domain/store'
import { lineageForLot, lineageForSource } from '../../../domain/lineage'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const sourceType = getRouterParam(event, 'sourceType') || ''
  const sourceId = getRouterParam(event, 'sourceId') || ''
  if (!sourceType || !sourceId) {
    throw createError({ statusCode: 400, statusMessage: 'sourceType and sourceId required' })
  }

  const store = await ensureStore()
  const events =
    sourceType.toLowerCase() === 'lot' || sourceType.toLowerCase() === 'incominglot' || sourceType.toLowerCase() === 'finishedlot'
      ? lineageForLot(store, sourceId)
      : lineageForSource(store, sourceType, sourceId)

  return {
    sourceType,
    sourceId,
    count: events.length,
    events,
  }
})