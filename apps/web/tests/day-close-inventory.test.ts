import { beforeEach, describe, expect, it } from 'vitest'
import { approveDayCloseSession, openDayCloseSession, submitDayCloseSession } from '../server/domain/day-close'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

function snapshotLots() {
  const store = useStore()
  return {
    incoming: store.incomingLots.map((lot) => ({ id: lot.id, quantities: { ...lot.quantities } })),
    finished: store.finishedLots.map((lot) => ({ id: lot.id, quantities: { ...lot.quantities }, bottles: lot.bottles })),
    tanks: store.tanks.map((tank) => ({ id: tank.id, contentsL: tank.contentsL })),
  }
}

describe('day-close inventory attestation', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
    useStore().dayCloseSessions = []
  })

  it('does not change lot quantity axes when a session is approved', () => {
    const store = useStore()
    const operator = store.users.find((row) => row.id === 'u-op')!
    const supervisor = store.users.find((row) => row.id === 'u-prod')!
    const before = snapshotLots()
    const session = openDayCloseSession(store, operator, new Date('2026-12-19T10:00:00.000Z'))
    submitDayCloseSession(store, operator, session.id)
    approveDayCloseSession(store, supervisor, session.id)
    expect(snapshotLots()).toEqual(before)
  })
})
