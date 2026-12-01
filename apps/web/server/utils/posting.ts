import { useStore } from '../domain/store'
import type { JournalEvent, User } from '../domain/types'
import { randomUUID } from 'node:crypto'

export function newId(prefix: string) {
  return `${prefix}-${randomUUID().slice(0, 8).toUpperCase()}`
}

export function postEvent(
  actor: User,
  input: {
    type: string
    sourceType?: string
    sourceId?: string
    payload: Record<string, unknown>
    idempotencyKey?: string
  },
) {
  const store = useStore()
  if (input.idempotencyKey && store.idempotency[input.idempotencyKey]) {
    return {
      reused: true as const,
      sourceId: store.idempotency[input.idempotencyKey],
      event: store.journal.find((e) => e.idempotencyKey === input.idempotencyKey),
    }
  }

  const event: JournalEvent = {
    id: newId('EVT'),
    type: input.type,
    actorId: actor.id,
    actorName: actor.name,
    at: new Date().toISOString(),
    facilityId: actor.facilityId,
    sourceType: input.sourceType,
    sourceId: input.sourceId,
    payload: input.payload,
    idempotencyKey: input.idempotencyKey,
  }
  store.journal.unshift(event)
  if (input.idempotencyKey && input.sourceId) {
    store.idempotency[input.idempotencyKey] = input.sourceId
  }
  return { reused: false as const, event }
}
