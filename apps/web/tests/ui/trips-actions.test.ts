import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { clearNuxtData } from '#app'
import { computed, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TripsPage from '../../app/pages/make-and-trace/procurement/trips/index.vue'
import { NAV_JOURNEYS } from '../../app/utils/nav'
import { buildCommandIndex } from '../../app/utils/command-index'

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
  api.mockImplementation(async (url: string) => {
    if (String(url).startsWith('/api/procurement')) return { trips }
    return {}
  })
})

describe('inbound trip row actions', () => {
  it('opens the row menu with status-specific actions and keeps Date second', async () => {
    const page = await mountSuspended(TripsPage)
    await flushPromises()
    const headers = page.findAll('th').map((cell) => cell.text().replace(/\s*[↑↓]\s*$/, '').trim())
    expect(headers.slice(0, 2)).toEqual(['Trip', 'Date'])
    expect(headers.at(-1)).toBe('Actions')
    expect(page.find('[data-testid="trip-receive-TRP-2610-07"]').exists()).toBe(false)

    await page.get('[data-testid="row-actions-TRP-2610-07"]').trigger('click')
    await flushPromises()
    const scheduledMenu = page.get('[data-testid="row-actions-menu-TRP-2610-07"]')
    expect(scheduledMenu.text()).toContain('Reschedule')
    expect(scheduledMenu.text()).toContain('Receive')

    await page.get('[data-testid="row-actions-TRP-2610-06"]').trigger('click')
    await flushPromises()
    const transitMenu = page.get('[data-testid="row-actions-menu-TRP-2610-06"]')
    expect(transitMenu.text()).toContain('Receive')
    expect(transitMenu.text()).not.toContain('Reschedule')

    expect(page.find('[data-testid="row-actions-TRP-2610-01"]').exists()).toBe(false)
  })

  it('hides forbidden trip actions for a limited receiving role', async () => {
    setRole('receiving', ['procurement.read', 'receiving.post'])
    const page = await mountSuspended(TripsPage)
    await flushPromises()
    await page.get('[data-testid="row-actions-TRP-2610-07"]').trigger('click')
    await flushPromises()
    const menu = page.get('[data-testid="row-actions-menu-TRP-2610-07"]')
    expect(menu.text()).toContain('Receive')
    expect(menu.text()).not.toContain('Reschedule')
  })

  it('shows no trip menu when the role has no allowed actions', async () => {
    setRole('logistics', ['procurement.read'])
    const page = await mountSuspended(TripsPage)
    await flushPromises()
    expect(page.find('[data-testid="row-actions-TRP-2610-07"]').exists()).toBe(false)
    expect(page.find('[data-testid="row-actions-TRP-2610-06"]').exists()).toBe(false)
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
