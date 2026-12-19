import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { clearNuxtData } from '#app'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import OpportunityPage from '../../app/pages/sell-and-settle/crm/pipeline/[id].vue'
import OrdersPage from '../../app/pages/sell-and-settle/crm/orders/index.vue'
import { adminSession } from './helpers'

const { api } = vi.hoisted(() => ({ api: vi.fn() }))
const salesUser = {
  id: 'u-sales',
  email: 'sales@summit.local',
  name: 'Grace Lyimo',
  role: 'sales',
  facilityId: 'fac-moshi',
  permissions: ['crm.read', 'crm.write', 'analytics.read'],
}

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () =>
  adminSession({
    user: { value: salesUser },
    can: (permission: string) => salesUser.permissions.includes(permission),
  }),
)
mockNuxtImport('useRoute', () => () => ({
  params: { id: 'OPP-UI-1' },
  path: '/sell-and-settle/crm/pipeline/OPP-UI-1',
  query: {},
  fullPath: '/sell-and-settle/crm/pipeline/OPP-UI-1',
}))
mockNuxtImport('$fetch', () => api)

const opportunity = {
  id: 'OPP-UI-1',
  accountId: 'ACC-002',
  name: 'Hotel house pour',
  stage: 'Negotiation',
  amount: 2_000_000,
  probability: 80,
  expectedClose: '2026-12-20',
  ownerId: 'u-sales',
  status: 'Open',
}

const account = {
  id: 'ACC-002',
  name: 'Dar Metro Hotels',
  status: 'Active',
  creditLimit: 15_000_000,
}

const salesOrders: Array<{ id: string; accountId: string; account: string; status: string; opportunityId?: string }> = [
  { id: 'SO-SEED-1', accountId: 'ACC-001', account: 'Kilimanjaro Distributors Ltd', status: 'Dispatched', opportunityId: 'OPP-006' },
]

function opportunityPayload() {
  const won = opportunity.status === 'Won'
  const reasons = won ? [] : ['Opportunity must be Won before convert to order']
  return {
    opportunity: { ...opportunity, account: account.name },
    account,
    convert: {
      allowed: won,
      reasons,
    },
    salesOrders: salesOrders.filter((row) => row.opportunityId === opportunity.id),
    salesOrderCount: salesOrders.length,
  }
}

beforeEach(() => {
  opportunity.status = 'Open'
  opportunity.stage = 'Negotiation'
  salesOrders.splice(1)
  clearNuxtData()
  api.mockReset()
  api.mockImplementation(async (url: string, opts?: { method?: string; body?: Record<string, unknown> }) => {
    const method = (opts?.method || 'GET').toUpperCase()
    if (url === '/api/crm/opportunities/OPP-UI-1') return opportunityPayload()
    if (url === '/api/workflows/opportunity/OPP-UI-1') {
      return {
        actions: opportunity.status === 'Open' ? [{ action: 'win', label: 'Mark won', to: 'Won' }] : [],
      }
    }
    if (url === '/api/workflows/transition' && method === 'POST') {
      opportunity.status = 'Won'
      opportunity.stage = 'Closed Won'
      return { ok: true, to: 'Won', action: 'win', nextActions: [] }
    }
    if (url === '/api/crm/opportunities/OPP-UI-1/convert-to-order' && method === 'POST') {
      const lines = (opts?.body?.lines as Array<{ productId?: string; cases?: number }> | undefined) || []
      if (!lines.length || !lines[0]?.productId || !(Number(lines[0]?.cases) > 0)) {
        const error = Object.assign(new Error('Validation failed'), {
          data: { errors: ['At least one product line is required', 'Quantity must be positive'] },
          statusMessage: 'Validation failed',
        })
        throw error
      }
      const created = {
        id: 'SO-UI-1',
        accountId: 'ACC-002',
        account: 'Dar Metro Hotels',
        status: 'Draft',
        opportunityId: 'OPP-UI-1',
      }
      salesOrders.push(created)
      return { salesOrder: created }
    }
    if (url === '/api/crm') {
      return { salesOrders }
    }
    throw new Error(`Unhandled UI api mock: ${method} ${url}`)
  })
})

describe('CRM convert to order UI', () => {
  it('lets sales mark Won without creating an order, then convert after validation', async () => {
    const wrapper = await mountSuspended(OpportunityPage, { attachTo: document.body })
    await flushPromises()
    expect(wrapper.text()).toContain('Hotel house pour')
    expect(wrapper.text()).toMatch(/OPP-006|sales order/i)

    const convert = wrapper.get('[data-testid="convert-to-order"]')
    expect(convert.attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toMatch(/Won/i)

    const markWon = wrapper.findAll('button').find((button) => /mark won/i.test(button.text()))
    expect(markWon).toBeTruthy()
    await markWon!.trigger('click')
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(api).toHaveBeenCalledWith(
      '/api/workflows/transition',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(salesOrders).toHaveLength(1)
    expect(wrapper.text()).not.toContain('SO-UI-1')

    const convertAfterWin = wrapper.get('[data-testid="convert-to-order"]')
    expect(convertAfterWin.attributes('disabled')).toBeUndefined()
    await convertAfterWin.trigger('click')
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(document.body.innerHTML).toMatch(/data-slot="dialog"|Convert to order/i)
    const submit = document.body.querySelector('[data-testid="convert-submit"]') as HTMLButtonElement | null
    expect(submit).toBeTruthy()
    submit!.click()
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('[data-testid="convert-errors"]')?.textContent || '').toMatch(
      /product line|quantity must be positive/i,
    )
    expect(salesOrders).toHaveLength(1)

    const product = document.body.querySelector('[data-testid="convert-product"]') as HTMLInputElement
    const quantity = document.body.querySelector('[data-testid="convert-qty"]') as HTMLInputElement
    product.value = 'p-red'
    product.dispatchEvent(new Event('input', { bubbles: true }))
    quantity.value = '2'
    quantity.dispatchEvent(new Event('input', { bubbles: true }))
    submit!.click()
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(api).toHaveBeenCalledWith(
      '/api/crm/opportunities/OPP-UI-1/convert-to-order',
      expect.objectContaining({ method: 'POST' }),
    )

    const orders = await mountSuspended(OrdersPage)
    expect(orders.text()).toContain('SO-UI-1')
    expect(wrapper.html()).not.toMatch(/border-l-|border-l\[/)
  })
})
