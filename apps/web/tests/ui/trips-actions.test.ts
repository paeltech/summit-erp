import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { clearNuxtData } from '#app'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TripsPage from '../../app/pages/make-and-trace/procurement/trips/index.vue'
import { NAV_JOURNEYS } from '../../app/utils/nav'
import { buildCommandIndex } from '../../app/utils/command-index'
import { adminSession } from './helpers'

const { api } = vi.hoisted(() => ({ api: vi.fn() }))

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () => adminSession())

const trips = [
  {
    id: 'TRP-2610-07',
    supplier: 'Dodoma Wine',
    vehicle: 'T 220 PQR',
    driver: 'Joseph Mrema',
    plannedQty: 1000,
    uom: 'L',
    eta: '2026-11-15T13:00:00.000Z',
    date: '2026-11-15T13:00:00.000Z',
    status: 'Scheduled',
  },
  {
    id: 'TRP-2610-06',
    supplier: 'Dodoma Wine',
    vehicle: 'T 778 MNO',
    driver: 'Amani Mwanga',
    plannedQty: 1000,
    uom: 'L',
    eta: '2026-11-14T09:00:00.000Z',
    date: '2026-11-14T09:00:00.000Z',
    status: 'In transit',
  },
  {
    id: 'TRP-2610-01',
    supplier: 'Dodoma Wine',
    vehicle: 'T 234 ABC',
    driver: 'Eliud Massawe',
    plannedQty: 1000,
    uom: 'L',
    eta: '2026-10-31T09:00:00.000Z',
    date: '2026-10-31T09:00:00.000Z',
    status: 'Received',
  },
]

beforeEach(() => {
  clearNuxtData()
  api.mockReset()
  api.mockImplementation(async (url: string) => {
    if (String(url).startsWith('/api/procurement')) return { trips }
    return {}
  })
})

describe('inbound trip row actions', () => {
  it('shows Reschedule on a scheduled trip and Receive on unreceived trips', async () => {
    const page = await mountSuspended(TripsPage)
    await flushPromises()
    const scheduled = page.find('[data-testid="trip-row-TRP-2610-07"]')
    const transit = page.find('[data-testid="trip-row-TRP-2610-06"]')
    const received = page.find('[data-testid="trip-row-TRP-2610-01"]')
    expect(page.text()).toContain('Actions')
    expect(scheduled.exists()).toBe(true)
    expect(scheduled.text()).toContain('Reschedule')
    expect(scheduled.text()).toContain('Receive')
    expect(transit.text()).toContain('Receive')
    expect(transit.text()).not.toContain('Reschedule')
    expect(received.text()).not.toContain('Receive')
    expect(received.text()).not.toContain('Reschedule')
  })

  it('removes the old receive page and nav links', () => {
    const receivePage = resolve(__dirname, '../../app/pages/make-and-trace/procurement/receive.vue')
    expect(existsSync(receivePage)).toBe(false)
    const navPaths = NAV_JOURNEYS.flatMap((journey) =>
      journey.sections.flatMap((section) => [section.to, ...(section.children || []).map((child) => child.to)]),
    )
    expect(navPaths).not.toContain('/make-and-trace/procurement/receive')
    expect(buildCommandIndex().some((item) => item.path === '/make-and-trace/procurement/receive')).toBe(false)
  })
})
