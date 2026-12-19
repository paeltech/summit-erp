import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { clearNuxtData } from '#app'
import { computed, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ReceiptsPage from '../../app/pages/make-and-trace/procurement/receipts/index.vue'
import { adminSession } from './helpers'

const { api, range } = vi.hoisted(() => ({
  api: vi.fn(),
  range: { value: '30d' as '7d' | '30d' | '90d' | 'all' },
}))

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () => adminSession())
mockNuxtImport('useWorkspaceFilters', () => () => ({
  filters: computed(() => ({ range: range.value })),
  queryParams: computed(() => ({ range: range.value, facility: 'fac-moshi' })),
  setFilter: async () => undefined,
  resetFilters: async () => undefined,
}))

const receipts = [
  {
    id: 'GRN-2610-020',
    supplierLot: 'CCC-CORK-441',
    measuredQty: 25000,
    varianceQty: 0,
    uom: 'ea',
    status: 'Posted',
    postedAt: '2026-11-12T15:00:00.000Z',
    date: '2026-11-12T15:00:00.000Z',
  },
  {
    id: 'GRN-RICH-01',
    supplierLot: 'DW-BULK-8800',
    measuredQty: 1788,
    varianceQty: -12,
    uom: 'L',
    status: 'Posted',
    postedAt: '2026-10-17T11:00:00.000Z',
    date: '2026-10-17T11:00:00.000Z',
  },
]

beforeEach(() => {
  clearNuxtData()
  api.mockReset()
  range.value = '30d'
  api.mockImplementation(async (url: string, opts?: { query?: { range?: string } }) => {
    if (!String(url).startsWith('/api/procurement')) return {}
    const selected = opts?.query?.range || range.value
    const rows =
      selected === '7d'
        ? receipts.filter((row) => row.id === 'GRN-2610-020')
        : receipts
    return { receipts: rows }
  })
})

describe('goods receipts dates and days filter', () => {
  it('shows a receipt row date in the shared format', async () => {
    const page = await mountSuspended(ReceiptsPage)
    await flushPromises()
    const text = page.text()
    expect(text).toContain('Date')
    expect(text).toContain('GRN-2610-020')
    expect(text).toContain('12 Nov 2026')
    const headers = page.findAll('th').map((cell) => cell.text().replace(/\s*[↑↓]\s*$/, '').trim())
    expect(headers.slice(0, 2)).toEqual(['GRN', 'Date'])
    expect(text).toContain('Quantity')
    expect(text).toContain('Measure')
  })

  it('hides receipts outside the selected days filter', async () => {
    range.value = '7d'
    const page = await mountSuspended(ReceiptsPage)
    await flushPromises()
    const text = page.text()
    expect(text).toContain('GRN-2610-020')
    expect(text).not.toContain('GRN-RICH-01')
    expect(api).toHaveBeenCalledWith(
      '/api/procurement',
      expect.objectContaining({ query: expect.objectContaining({ range: '7d' }) }),
    )
  })
})
