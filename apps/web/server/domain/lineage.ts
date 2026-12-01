/**
 * Event lineage for a source record — Tailor/modern ERP audit + trace pattern.
 * Walks the journal and related keys without new tables (Layerbase-safe).
 */
import type { ErpStore, JournalEvent } from './types'

export type LineageNode = {
  id: string
  type: string
  at: string
  actorName: string
  facilityId: string
  sourceType?: string
  sourceId?: string
  summary: string
}

function summarize(event: JournalEvent): string {
  const keys = Object.keys(event.payload || {}).slice(0, 4)
  if (!keys.length) return event.type
  const bits = keys.map((k) => {
    const v = event.payload[k]
    return `${k}=${typeof v === 'object' ? '…' : String(v)}`
  })
  return `${event.type} · ${bits.join(', ')}`
}

/** Direct journal events for a source, newest first. */
export function lineageForSource(
  store: ErpStore,
  sourceType: string,
  sourceId: string,
): LineageNode[] {
  return store.journal
    .filter(
      (e) =>
        (e.sourceType === sourceType && e.sourceId === sourceId) ||
        e.sourceId === sourceId ||
        String(e.payload?.sourceId || '') === sourceId ||
        String(e.payload?.id || '') === sourceId,
    )
    .map((e) => ({
      id: e.id,
      type: e.type,
      at: e.at,
      actorName: e.actorName,
      facilityId: e.facilityId,
      sourceType: e.sourceType,
      sourceId: e.sourceId,
      summary: summarize(e),
    }))
}

/** Expand lot lineage: lot events + receipt/inspection references that mention the lot. */
export function lineageForLot(store: ErpStore, lotId: string): LineageNode[] {
  const related = new Set<string>([lotId])
  for (const r of store.receipts) {
    if (r.incomingLotId === lotId) related.add(r.id)
  }
  for (const ins of store.inspections) {
    if (ins.lotId === lotId) related.add(ins.id)
  }

  return store.journal
    .filter((e) => {
      if (e.sourceId && related.has(e.sourceId)) return true
      const payload = e.payload || {}
      return Object.values(payload).some((v) => typeof v === 'string' && related.has(v))
    })
    .map((e) => ({
      id: e.id,
      type: e.type,
      at: e.at,
      actorName: e.actorName,
      facilityId: e.facilityId,
      sourceType: e.sourceType,
      sourceId: e.sourceId,
      summary: summarize(e),
    }))
}
