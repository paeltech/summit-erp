import { beforeEach, describe, expect, it } from 'vitest'
import {
  approveDayCloseSession,
  assertOpsAllowed,
  openDayCloseSession,
  submitDayCloseSession,
  waiveDayCloseSession,
} from '../server/domain/day-close'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

const INCOMPLETE = ['open', 'in_progress', 'submitted', 'returned'] as const

describe('day-close ops gate', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
    useStore().dayCloseSessions = []
  })

  it.each(INCOMPLETE)('rejects transfer and new WO/release while prior unit is %s', (status) => {
    const store = useStore()
    const operator = store.users.find((row) => row.id === 'u-op')!
    const warehouse = store.users.find((row) => row.id === 'u-wh')!
    const prior = openDayCloseSession(store, operator, new Date('2026-12-18T10:00:00.000Z'))
    prior.status = status
    const warehousePrior = openDayCloseSession(store, warehouse, new Date('2026-12-18T10:00:00.000Z'))
    warehousePrior.status = status

    expect(() => assertOpsAllowed(store, operator, 'workOrder', new Date('2026-12-19T10:00:00.000Z'))).toThrow(
      /close|incomplete|prior/i,
    )
    expect(() => assertOpsAllowed(store, warehouse, 'transfer', new Date('2026-12-19T10:00:00.000Z'))).toThrow(
      /close|incomplete|prior/i,
    )
  })

  it.each(['closed', 'waived'] as const)('allows ops after prior unit is %s', (status) => {
    const store = useStore()
    const operator = store.users.find((row) => row.id === 'u-op')!
    const supervisor = store.users.find((row) => row.id === 'u-prod')!
    const prior = openDayCloseSession(store, operator, new Date('2026-12-18T10:00:00.000Z'))
    if (status === 'closed') {
      submitDayCloseSession(store, operator, prior.id)
      approveDayCloseSession(store, supervisor, prior.id)
    } else {
      waiveDayCloseSession(store, supervisor, prior.id)
    }
    expect(() => assertOpsAllowed(store, operator, 'workOrder', new Date('2026-12-19T10:00:00.000Z'))).not.toThrow()
  })

  it('does not treat login as blocked when the prior day is incomplete', () => {
    const store = useStore()
    const operator = store.users.find((row) => row.id === 'u-op')!
    const prior = openDayCloseSession(store, operator, new Date('2026-12-18T10:00:00.000Z'))
    prior.status = 'open'
    expect(store.users.some((user) => user.email === 'operator@summit.local')).toBe(true)
    expect(() => assertOpsAllowed(store, operator, 'login', new Date('2026-12-19T10:00:00.000Z'))).not.toThrow()
  })
})
