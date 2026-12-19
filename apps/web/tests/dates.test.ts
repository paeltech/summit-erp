import { describe, expect, it } from 'vitest'
import { formatDate } from '../app/utils/dates'
import { inRange } from '../server/domain/filters'
import { receiptDate, recordDate } from '../server/domain/dates'
import { createSeedStore } from '../server/domain/seed'

describe('shared date format', () => {
  it('formats stored timestamps as day month year', () => {
    expect(formatDate('2026-11-12T15:00:00.000Z')).toBe('12 Nov 2026')
    expect(formatDate('2026-11-14')).toBe('14 Nov 2026')
    expect(formatDate('')).toBe('')
  })
})

describe('record dates', () => {
  it('uses a receipt posted date and falls back to the trip ETA', () => {
    const store = createSeedStore()
    const posted = store.receipts.find((row) => row.id === 'GRN-2610-020')
    expect(receiptDate(store, posted!)).toBe(posted!.postedAt)

    const trip = store.trips.find((row) => row.id === posted!.tripId)!
    expect(receiptDate(store, { ...posted!, postedAt: undefined })).toBe(trip.eta)
  })

  it('does not invent a date when nothing related is stored', () => {
    const store = createSeedStore()
    expect(recordDate(store, 'SalesOrder', 'SO-MISSING')).toBe('')
  })

  it('keeps November receipts inside 30 days of the seed calendar and outside 7 days when older', () => {
    expect(inRange('2026-11-12T15:00:00.000Z', '30d')).toBe(true)
    expect(inRange('2026-10-17T11:00:00.000Z', '7d')).toBe(false)
    expect(inRange('2026-10-17T11:00:00.000Z', 'all')).toBe(true)
  })
})
