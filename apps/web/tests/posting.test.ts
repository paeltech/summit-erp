import { beforeEach, describe, expect, it } from 'vitest'
import { resetStore, useStore } from '../server/domain/store'
import { postEvent } from '../server/utils/posting'

describe('posting engine idempotency', () => {
  beforeEach(() => {
    resetStore()
  })

  it('reuses original posting for the same idempotency key', () => {
    const store = useStore()
    const actor = store.users[0]!
    const first = postEvent(actor, {
      type: 'StockMovementPosted',
      sourceType: 'Transfer',
      sourceId: 'TR-1',
      idempotencyKey: 'xfer-1',
      payload: { litres: 500 },
    })
    const second = postEvent(actor, {
      type: 'StockMovementPosted',
      sourceType: 'Transfer',
      sourceId: 'TR-1',
      idempotencyKey: 'xfer-1',
      payload: { litres: 500 },
    })
    expect(first.reused).toBe(false)
    expect(second.reused).toBe(true)
    expect(store.journal.filter((j) => j.idempotencyKey === 'xfer-1')).toHaveLength(1)
  })
})
