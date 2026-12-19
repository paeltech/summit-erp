import { beforeEach, describe, expect, it } from 'vitest'
import {
  CONVERT_CREDIT_RULE,
  convertOpportunityToOrder,
} from '../server/domain/crm-convert-to-order'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'
import { applyWorkflowTransition } from '../server/domain/workflows'

const VALID_LINES = [{ productId: 'p-red', cases: 2, unitPrice: 48_000 }]

describe('convert opportunity to sales order', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('locks the v1 credit rule: Active account, creditLimit covers the order, or admin override', () => {
    expect(CONVERT_CREDIT_RULE.accountMustBeActive).toBe(true)
    expect(CONVERT_CREDIT_RULE.creditLimitMustCoverOrder).toBe(true)
    expect(CONVERT_CREDIT_RULE.overridePermission).toBe('admin.*')
  })

  it('requires a Won opportunity, an account, at least one product line, and a positive qty', () => {
    const store = useStore()
    const sales = store.users.find((user) => user.role === 'sales')!
    const before = store.salesOrders.length

    expect(() =>
      convertOpportunityToOrder(store, sales, {
        opportunityId: 'OPP-001',
        lines: VALID_LINES,
      }),
    ).toThrow(/won/i)

    applyWorkflowTransition(store, sales, {
      machine: 'opportunity',
      id: 'OPP-001',
      action: 'win',
    })

    expect(() =>
      convertOpportunityToOrder(store, sales, {
        opportunityId: 'OPP-001',
        lines: [],
      }),
    ).toThrow(/product line/i)

    expect(() =>
      convertOpportunityToOrder(store, sales, {
        opportunityId: 'OPP-001',
        lines: [{ productId: 'p-red', cases: 0, unitPrice: 48_000 }],
      }),
    ).toThrow(/qty|quantity|positive/i)

    const missingAccount = store.opportunities.find((row) => row.id === 'OPP-008')!
    missingAccount.status = 'Won'
    expect(() =>
      convertOpportunityToOrder(store, sales, {
        opportunityId: 'OPP-008',
        lines: VALID_LINES,
      }),
    ).toThrow(/account/i)

    expect(store.salesOrders).toHaveLength(before)
  })

  it('rejects inactive accounts and orders above creditLimit unless the actor has override', () => {
    const store = useStore()
    const sales = store.users.find((user) => user.role === 'sales')!
    const admin = store.users.find((user) => user.role === 'admin')!
    const before = store.salesOrders.length

    const prospect = store.opportunities.find((row) => row.id === 'OPP-007')!
    prospect.status = 'Won'
    expect(() =>
      convertOpportunityToOrder(store, sales, {
        opportunityId: 'OPP-007',
        lines: VALID_LINES,
      }),
    ).toThrow(/active/i)

    applyWorkflowTransition(store, sales, {
      machine: 'opportunity',
      id: 'OPP-005',
      action: 'win',
    })
    expect(() =>
      convertOpportunityToOrder(store, sales, {
        opportunityId: 'OPP-005',
        lines: [{ productId: 'p-red', cases: 200, unitPrice: 48_000 }],
      }),
    ).toThrow(/credit/i)
    expect(store.salesOrders).toHaveLength(before)

    const overridden = convertOpportunityToOrder(store, admin, {
      opportunityId: 'OPP-005',
      lines: [{ productId: 'p-red', cases: 200, unitPrice: 48_000 }],
      creditOverride: true,
    })
    expect(overridden.salesOrder.opportunityId).toBe('OPP-005')
    expect(store.salesOrders).toHaveLength(before + 1)
  })

  it('creates a sales order with opportunityId and does not assume OPP-006 is a 1:1 historical link', () => {
    const store = useStore()
    const sales = store.users.find((user) => user.role === 'sales')!
    const seedOrdersForOpp006 = store.salesOrders.filter((row) => row.opportunityId === 'OPP-006')
    expect(seedOrdersForOpp006.length).toBeGreaterThanOrEqual(1)

    applyWorkflowTransition(store, sales, {
      machine: 'opportunity',
      id: 'OPP-002',
      action: 'win',
    })
    const result = convertOpportunityToOrder(store, sales, {
      opportunityId: 'OPP-002',
      lines: VALID_LINES,
    })

    expect(result.salesOrder.opportunityId).toBe('OPP-002')
    expect(result.salesOrder.accountId).toBe('ACC-002')
    expect(result.salesOrder.lines).toEqual(VALID_LINES)
    expect(store.salesOrders.some((row) => row.id === result.salesOrder.id)).toBe(true)
    expect(store.salesOrders.filter((row) => row.opportunityId === 'OPP-006')).toHaveLength(
      seedOrdersForOpp006.length,
    )
  })

  it('does not create a sales order when an opportunity is marked Won', () => {
    const store = useStore()
    const sales = store.users.find((user) => user.role === 'sales')!
    const before = store.salesOrders.length

    const result = applyWorkflowTransition(store, sales, {
      machine: 'opportunity',
      id: 'OPP-003',
      action: 'win',
    })

    expect(result.to).toBe('Won')
    expect(store.opportunities.find((row) => row.id === 'OPP-003')?.status).toBe('Won')
    expect(store.salesOrders).toHaveLength(before)
  })
})
