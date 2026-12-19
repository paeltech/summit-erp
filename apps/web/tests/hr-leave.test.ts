import { beforeEach, describe, expect, it } from 'vitest'
import { requestLeave, transitionLeave } from '../server/domain/hr'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('HR leave', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('moves requested leave to approved, rejected, or cancelled', () => {
    const store = useStore()
    const employeeId = store.employees[0]!.id
    const approved = requestLeave(store, { employeeId, from: '2026-12-21', to: '2026-12-22', reason: 'Family' })
    expect(approved.status).toBe('requested')
    expect(transitionLeave(store, approved.id, 'approve').status).toBe('approved')

    const rejected = requestLeave(store, { employeeId, from: '2026-12-23', to: '2026-12-23', reason: 'Personal' })
    expect(transitionLeave(store, rejected.id, 'reject').status).toBe('rejected')

    const cancelled = requestLeave(store, { employeeId, from: '2026-12-24', to: '2026-12-24', reason: 'Travel' })
    expect(transitionLeave(store, cancelled.id, 'cancel').status).toBe('cancelled')
  })

  it('throws on illegal leave transitions', () => {
    const store = useStore()
    const leave = requestLeave(store, {
      employeeId: store.employees[0]!.id,
      from: '2026-12-26',
      to: '2026-12-26',
      reason: 'Clinic',
    })
    transitionLeave(store, leave.id, 'approve')
    expect(() => transitionLeave(store, leave.id, 'reject')).toThrow(/illegal|invalid/i)
    expect(() => transitionLeave(store, leave.id, 'approve')).toThrow(/illegal|invalid/i)
  })
})
