import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { clearNuxtData } from '#app'
import { computed, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProductionPage from '../../app/pages/make-and-trace/production/index.vue'

const { api, sessionUser } = vi.hoisted(() => ({
  api: vi.fn(),
  sessionUser: {
    value: {
      id: 'u-admin',
      email: 'admin@summit.local',
      name: 'Amina Mwanga',
      role: 'admin',
      facilityId: 'fac-moshi',
      permissions: ['admin.*'],
    },
  },
}))

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () => ({
  user: computed(() => sessionUser.value),
  pending: ref(false),
  demoMode: computed(() => false),
  refresh: async () => undefined,
  login: async () => sessionUser.value,
  logout: async () => undefined,
  can: (permission: string) =>
    sessionUser.value.permissions.includes('admin.*') || sessionUser.value.permissions.includes(permission),
}))

const seedWorkOrders = [
  {
    id: 'WO-2610-04',
    date: '2026-11-10T08:00:00.000Z',
    product: 'Summit Reserve Wine – Red Blend',
    description: 'Summit Reserve Wine – Red Blend',
    targetLitres: 3000,
    uom: 'L',
    measure: 'litres',
    status: 'Released',
    href: '/make-and-trace/production/work-orders/WO-2610-04',
  },
  {
    id: 'WO-2610-05',
    date: '2026-11-09T08:00:00.000Z',
    product: 'Summit Mango Juice',
    description: 'Summit Mango Juice',
    targetLitres: 1000,
    uom: 'L',
    measure: 'litres',
    status: 'Draft',
    href: '/make-and-trace/production/work-orders/WO-2610-05',
  },
]
const workOrders = seedWorkOrders.map((row) => ({ ...row }))

const createableProducts = [
  {
    id: 'p-red',
    name: 'Summit Reserve Wine – Red Blend',
    sku: 'SW-RED-750',
    brand: 'Summit Reserve Wine',
    vintage: '2024',
    origin: 'Tanzania',
    uom: 'L',
    definitionId: 'WD-RED-1',
  },
  {
    id: 'p-juice',
    name: 'Summit Mango Juice',
    sku: 'SJ-MANGO-500',
    uom: 'L',
    definitionId: 'WD-JUICE-1',
  },
]

const definitions = [
  {
    id: 'WD-RED-1',
    productId: 'p-red',
    product: 'Summit Reserve Wine – Red Blend',
    status: 'Approved',
    version: 1,
    inputs: [
      { productId: 'm-bulk-red', qtyPerOutput: 1.02, uom: 'L' },
      { productId: 'm-bottle-750', qtyPerOutput: 1.3333, uom: 'ea' },
    ],
    outputs: [{ productId: 'p-red', yieldRatio: 1, uom: 'L', isPrimary: true }],
  },
  {
    id: 'WD-JUICE-1',
    productId: 'p-juice',
    product: 'Summit Mango Juice',
    status: 'Approved',
    version: 1,
    inputs: [{ productId: 'm-sugar', qtyPerOutput: 0.05, uom: 'kg' }],
    outputs: [{ productId: 'p-juice', yieldRatio: 1, uom: 'L', isPrimary: true }],
  },
]

function productionPayload() {
  return {
    kpis: [{ label: 'Open work orders', value: workOrders.length, href: '/make-and-trace/production' }],
    outputChart: [],
    outputByProductOverTime: { categories: [], series: [] },
    workOrders: [...workOrders],
    definitions,
    createableProducts,
    tanks: [],
  }
}

function setRole(role: string, permissions: string[]) {
  sessionUser.value = {
    id: `u-${role}`,
    email: `${role}@summit.local`,
    name: role,
    role,
    facilityId: 'fac-moshi',
    permissions,
  }
}

beforeEach(() => {
  clearNuxtData()
  api.mockReset()
  setRole('admin', ['admin.*'])
  workOrders.splice(0, workOrders.length, ...seedWorkOrders.map((row) => ({ ...row })))
  api.mockImplementation(async (url: string, opts?: { method?: string; body?: Record<string, unknown> }) => {
    const method = (opts?.method || 'GET').toUpperCase()
    if (url === '/api/config') return { productCategories: [], qcStatuses: [] }
    if (String(url).startsWith('/api/production') && method === 'GET') return productionPayload()
    if (url === '/api/production/work-orders' && method === 'POST') {
      const created = {
        id: 'WO-UI-NEW',
        date: '2026-12-21T08:00:00.000Z',
        productId: String(opts?.body?.productId || ''),
        product: createableProducts.find((row) => row.id === opts?.body?.productId)?.name || '',
        description: String(opts?.body?.description || ''),
        targetLitres: Number(opts?.body?.targetQty || 0),
        uom: 'L',
        measure: 'litres',
        status: 'Draft',
        href: '/make-and-trace/production/work-orders/WO-UI-NEW',
      }
      workOrders.unshift(created)
      return { workOrder: created }
    }
    throw new Error(`Unhandled UI api mock: ${method} ${url}`)
  })
})

describe('work order create UI', () => {
  it('creates a work order with description, quantity, and measure from the admin form', async () => {
    const wrapper = await mountSuspended(ProductionPage, { attachTo: document.body })
    await flushPromises()
    expect(wrapper.text()).toContain('Production')
    expect(wrapper.html()).not.toMatch(/border-l-|border-l\[/)

    const headerCells = wrapper.findAll('th').map((cell) => cell.text())
    expect(headerCells[0]).toMatch(/Work order/i)
    expect(headerCells[1]).toMatch(/Date/i)

    const create = wrapper.get('[data-testid="wo-create"]')
    expect(create.attributes('disabled')).toBeUndefined()
    await create.trigger('click')
    await flushPromises()
    expect(document.body.innerHTML).toMatch(/New work order/i)

    const product = document.body.querySelector('[data-testid="wo-product"]') as HTMLSelectElement
    product.value = 'p-juice'
    product.dispatchEvent(new Event('change', { bubbles: true }))
    await flushPromises()

    const description = document.body.querySelector('[data-testid="wo-description"]') as HTMLInputElement
    description.value = 'Juice fill for tasting'
    description.dispatchEvent(new Event('input', { bubbles: true }))

    const qty = document.body.querySelector('[data-testid="wo-target-qty"]') as HTMLInputElement
    qty.value = '800'
    qty.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()

    expect(document.body.textContent).toMatch(/litres|Measure/i)
    expect(document.body.textContent).toMatch(/Summit Mango Juice|kg/i)

    ;(document.body.querySelector('[data-testid="wo-create-save"]') as HTMLButtonElement).click()
    await flushPromises()

    expect(api).toHaveBeenCalledWith(
      '/api/production/work-orders',
      expect.objectContaining({
        method: 'POST',
        body: expect.objectContaining({
          productId: 'p-juice',
          definitionId: 'WD-JUICE-1',
          targetQty: 800,
          description: 'Juice fill for tasting',
        }),
      }),
    )
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('WO-UI-NEW')
    })
  })

  it('keeps the default quantity submittable in a native browser form', async () => {
    const wrapper = await mountSuspended(ProductionPage, { attachTo: document.body })
    await flushPromises()
    await wrapper.get('[data-testid="wo-create"]').trigger('click')
    await flushPromises()

    const qty = document.body.querySelector('[data-testid="wo-target-qty"]') as HTMLInputElement
    const form = document.body.querySelector('[data-testid="wo-create-form"]') as HTMLFormElement
    expect(qty.value).toBe('1000')
    expect(qty.step).toBe('any')
    expect(qty.checkValidity()).toBe(true)
    expect(form.checkValidity()).toBe(true)
  })

  it('hides create for an operator and keeps role-limited row actions', async () => {
    setRole('operator', ['production.read', 'production.execute'])
    const wrapper = await mountSuspended(ProductionPage, { attachTo: document.body })
    await flushPromises()
    expect(wrapper.find('[data-testid="wo-create"]').exists()).toBe(false)

    await wrapper.get('[data-testid="row-actions-WO-2610-04"]').trigger('click')
    await flushPromises()
    const menu = wrapper.get('[data-testid="row-actions-menu-WO-2610-04"]')
    expect(menu.text()).toContain('Execute')
    expect(menu.text()).toContain('Open work order')
    expect(menu.text()).not.toContain('Release')
  })

  it('shows Release on a Draft work order for a production manager', async () => {
    setRole('production_manager', [
      'production.read',
      'production.release',
      'production.execute',
      'inventory.read',
    ])
    const wrapper = await mountSuspended(ProductionPage, { attachTo: document.body })
    await flushPromises()
    expect(wrapper.get('[data-testid="wo-create"]').exists()).toBe(true)

    await wrapper.get('[data-testid="row-actions-WO-2610-05"]').trigger('click')
    await flushPromises()
    const menu = wrapper.get('[data-testid="row-actions-menu-WO-2610-05"]')
    expect(menu.text()).toContain('Release')
    expect(menu.text()).not.toContain('Execute')
  })
})
