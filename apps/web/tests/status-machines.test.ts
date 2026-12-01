import { beforeEach, describe, expect, it } from 'vitest'
import { assertTransition, listTransitions, resolveTransition } from '../server/domain/status-machines'
import { applyWorkflowTransition } from '../server/domain/workflows'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('status machines', () => {
  it('lists PO approval transitions from Needs review', () => {
    const actions = listTransitions('purchaseOrder', 'Needs review').map((t) => t.action)
    expect(actions).toContain('approve')
    expect(actions).toContain('cancel')
  })

  it('rejects invalid transitions', () => {
    expect(resolveTransition('purchaseOrder', 'Closed', 'approve')).toBeUndefined()
    expect(() => assertTransition('requisition', 'Draft', 'approve')).toThrow(/Invalid/)
  })
})

describe('workflow transitions', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('approves a Needs review PO and journals the event', () => {
    const store = useStore()
    const actor = store.users.find((u) => u.role === 'admin')!
    const po = store.purchaseOrders.find((p) => p.status === 'Needs review')
    expect(po).toBeTruthy()

    const result = applyWorkflowTransition(store, actor, {
      machine: 'purchaseOrder',
      id: po!.id,
      action: 'approve',
      idempotencyKey: `test-approve-${po!.id}`,
    })

    expect(result.to).toBe('Open')
    expect(po!.status).toBe('Open')
    expect(store.journal[0]?.type).toBe('WorkflowTransition')
    expect(store.journal[0]?.sourceId).toBe(po!.id)
  })
})
