import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { clearNuxtData } from '#app'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SuppliersPage from '../../app/pages/make-and-trace/procurement/suppliers/index.vue'
import { adminSession } from './helpers'

const { api } = vi.hoisted(() => ({ api: vi.fn() }))

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () => adminSession())

beforeEach(() => {
  clearNuxtData()
  api.mockReset()
  api.mockImplementation(async (url: string) => {
    if (url === '/api/config') return { procurementCategories: [], qcStatuses: [] }
    if (String(url).startsWith('/api/procurement')) {
      return {
        suppliers: [
          {
            id: 'sup-pack',
            name: 'East Africa Packaging',
            terms: 'Net 15',
            leadDays: 7,
            status: 'approved',
            suppliesSummary: 'Bottles, labels +1',
            supplies: ['Clear Bordeaux bottle 750ml', 'Red Blend front label', '12-bottle shipper carton'],
          },
        ],
      }
    }
    return {}
  })
})

describe('suppliers table supplies', () => {
  it('shows what a supplier supplies on the row', async () => {
    const page = await mountSuspended(SuppliersPage)
    await flushPromises()
    const text = page.text()
    expect(text).toContain('East Africa Packaging')
    expect(text).toContain('Supplies')
    expect(text).toContain('Bottles, labels +1')
  })
})
