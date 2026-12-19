import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { clearNuxtData } from '#app'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PurchaseOrdersPage from '../../app/pages/make-and-trace/procurement/purchase-orders/index.vue'
import RequisitionsPage from '../../app/pages/make-and-trace/procurement/requisitions/index.vue'
import ReceiptsPage from '../../app/pages/make-and-trace/procurement/receipts/index.vue'
import { adminSession } from './helpers'

const { api } = vi.hoisted(() => ({ api: vi.fn() }))

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () => adminSession())

const procurement = {
  suppliers: [{ id: 'sup-pack', name: 'East Africa Packaging' }],
  purchaseOrders: [
    {
      id: 'PO-2610-016',
      supplier: 'East Africa Packaging',
      product: 'Clear Bordeaux bottle 750ml',
      plannedQty: 48000,
      plannedLitres: 48000,
      uom: 'ea',
      status: 'Open',
    },
    {
      id: 'PO-2610-017',
      supplier: 'Coast Closures',
      product: 'Natural cork #9',
      plannedQty: 50000,
      plannedLitres: 50000,
      uom: 'ea',
      status: 'Open',
    },
    {
      id: 'PO-2610-020',
      supplier: 'Kilimanjaro Sugar',
      product: 'Refined sugar 50kg bag',
      plannedQty: 2000,
      plannedLitres: 2000,
      uom: 'kg',
      status: 'Needs review',
    },
  ],
  requisitions: [
    {
      id: 'REQ-2610-03',
      supplier: 'East Africa Packaging',
      product: 'Clear Bordeaux bottle 750ml',
      plannedQty: 48000,
      plannedLitres: 48000,
      uom: 'ea',
      status: 'Submitted',
    },
  ],
  receipts: [
    {
      id: 'GRN-2610-020',
      supplierLot: 'CCC-CORK-441',
      measuredQty: 25000,
      measuredLitres: 25000,
      varianceQty: 0,
      varianceLitres: 0,
      uom: 'ea',
      status: 'Posted',
    },
  ],
}

beforeEach(() => {
  clearNuxtData()
  api.mockReset()
  api.mockImplementation(async (url: string) => {
    if (url === '/api/config') {
      return { procurementCategories: [], qcStatuses: [] }
    }
    if (String(url).startsWith('/api/procurement')) return procurement
    return {}
  })
})

describe('procurement mixed-unit tables', () => {
  it('shows bottle and cork purchase rows as quantity and count, not Litres', async () => {
    const page = await mountSuspended(PurchaseOrdersPage)
    await flushPromises()
    const text = page.text()
    expect(text).toContain('Quantity')
    expect(text).toContain('Measure')
    expect(text).toContain('Clear Bordeaux bottle 750ml')
    expect(text).toContain('Natural cork #9')
    expect(text).toContain('48000')
    expect(text).toContain('count')
    expect(text).toContain('kg')
    expect(text).not.toMatch(/\bLitres\b/)
  })

  it('shows a bottle requisition with count rather than Litres', async () => {
    const page = await mountSuspended(RequisitionsPage)
    await flushPromises()
    const text = page.text()
    expect(text).toContain('Quantity')
    expect(text).toContain('Measure')
    expect(text).toContain('count')
    expect(text).not.toMatch(/\bLitres\b/)
  })

  it('shows a cork receipt measure as count rather than litres', async () => {
    const page = await mountSuspended(ReceiptsPage)
    await flushPromises()
    const text = page.text()
    expect(text).toContain('Quantity')
    expect(text).toContain('Measure')
    expect(text).toContain('count')
    expect(text).not.toMatch(/Measured \(L\)/)
    expect(text).not.toMatch(/\bLitres\b/)
  })
})
