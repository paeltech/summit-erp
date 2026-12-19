import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { clearNuxtData } from '#app'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TopBar from '../../app/components/shell/TopBar.vue'
import CloseDayPage from '../../app/pages/day-close/index.vue'
import ReviewPage from '../../app/pages/day-close/review.vue'
import TransferPage from '../../app/pages/make-and-trace/inventory/transfer.vue'
import { adminSession } from './helpers'

const { api } = vi.hoisted(() => ({ api: vi.fn() }))

const operatorUser = {
  id: 'u-op',
  email: 'operator@summit.local',
  name: 'Rehema Kyara',
  role: 'operator',
  facilityId: 'fac-moshi',
  permissions: ['production.read', 'production.execute'],
}

const supervisorUser = {
  id: 'u-prod',
  email: 'production@summit.local',
  name: 'Peter Mushi',
  role: 'production_manager',
  facilityId: 'fac-moshi',
  permissions: ['production.read', 'production.release', 'production.execute', 'inventory.transfer'],
}

const warehouseUser = {
  id: 'u-wh',
  email: 'warehouse@summit.local',
  name: 'Lightness Shao',
  role: 'warehouse',
  facilityId: 'fac-moshi',
  permissions: ['inventory.read', 'inventory.transfer'],
}

let sessionFactory = () =>
  adminSession({
    user: { value: operatorUser },
    can: (permission: string) => operatorUser.permissions.includes(permission),
  })

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () => sessionFactory())

const session = {
  id: 'DCS-UI-1',
  status: 'open',
  closeUnitKey: 'Africa/Dar_es_Salaam:Day A:2026-12-19',
  lines: [
    { id: 'LN-1', label: 'WO WO-2610-04 · Summit Reserve Wine – Red Blend · 3000 L · Released', expectedQty: 2, actualQty: 2, sourceType: 'workOrder', sourceId: 'WO-2610-04', uom: 'L' },
  ],
}

beforeEach(() => {
  clearNuxtData()
  api.mockReset()
  session.status = 'open'
  sessionFactory = () =>
    adminSession({
      user: { value: operatorUser },
      can: (permission: string) => operatorUser.permissions.includes(permission),
    })
})

describe('day-close UI', () => {
  it('shows header Close day and a prefilled expected form', async () => {
    api.mockImplementation(async (url: string) => {
      if (url === '/api/day-close/sessions/mine') return { sessions: [session], current: session }
      if (url === '/api/day-close/sessions/DCS-UI-1') return { session }
      return { sessions: [session], current: session, alerts: [], count: 0 }
    })
    const header = await mountSuspended(TopBar)
    await flushPromises()
    expect(header.text()).toMatch(/Close day/)

    const page = await mountSuspended(CloseDayPage)
    await flushPromises()
    expect(page.text()).toMatch(/Open work orders|expected/i)
    expect(page.text()).toContain('WO-2610-04')
    expect(page.text()).toContain('Summit Reserve Wine – Red Blend')
    expect(page.text()).toContain('Measure')
    expect(page.text()).toContain('litres')
    expect((page.get('[data-testid="day-close-expected-LN-1"]').element as HTMLInputElement).value).toBe('2')
  })

  it('blocks expected adjustment without a reason', async () => {
    api.mockImplementation(async (url: string, opts?: { method?: string }) => {
      if (url === '/api/day-close/sessions/mine') return { sessions: [session], current: session }
      if (url === '/api/day-close/sessions/DCS-UI-1') return { session }
      if (String(url).includes('/lines') && opts?.method === 'PUT') throw new Error('expected adjust reason required')
      return { session }
    })
    const page = await mountSuspended(CloseDayPage)
    await flushPromises()
    await page.get('[data-testid="day-close-expected-LN-1"]').setValue('3')
    await page.get('[data-testid="day-close-save"]').trigger('click')
    await flushPromises()
    expect(page.text()).toMatch(/reason/i)
  })

  it('lets the operator submit and hides self-close', async () => {
    api.mockImplementation(async (url: string, opts?: { method?: string }) => {
      if (url === '/api/day-close/sessions/mine') return { sessions: [session], current: session }
      if (url === '/api/day-close/sessions/DCS-UI-1/submit' && opts?.method === 'POST') {
        session.status = 'submitted'
        return { session }
      }
      return { session }
    })
    const page = await mountSuspended(CloseDayPage)
    await flushPromises()
    await page.get('[data-testid="day-close-submit"]').trigger('click')
    await flushPromises()
    expect(api).toHaveBeenCalledWith('/api/day-close/sessions/DCS-UI-1/submit', expect.objectContaining({ method: 'POST' }))
    expect(page.find('[data-testid="day-close-approve"]').exists()).toBe(false)
  })

  it('lets a supervisor compare expected vs actual and approve', async () => {
    sessionFactory = () =>
      adminSession({
        user: { value: supervisorUser },
        can: (permission: string) => supervisorUser.permissions.includes(permission),
      })
    const submitted = {
      ...session,
      status: 'submitted',
      lines: [{ ...session.lines[0], actualQty: 1 }],
    }
    api.mockImplementation(async (url: string, opts?: { method?: string }) => {
      if (url === '/api/day-close/review') return { sessions: [submitted] }
      if (url === '/api/day-close/sessions/DCS-UI-1') return { session: submitted }
      if (url === '/api/day-close/sessions/DCS-UI-1/approve' && opts?.method === 'POST') {
        return { session: { ...submitted, status: 'closed', reviewedBy: 'u-prod' } }
      }
      return { sessions: [submitted] }
    })
    const page = await mountSuspended(ReviewPage)
    await flushPromises()
    expect(page.text()).toMatch(/expected/i)
    expect(page.text()).toMatch(/actual/i)
    expect(page.text()).toContain('WO-2610-04')
    expect(page.text()).toContain('Summit Reserve Wine – Red Blend')
    expect(page.text()).toContain('Measure')
    await page.get('[data-testid="day-close-approve"]').trigger('click')
    await flushPromises()
    expect(api).toHaveBeenCalledWith('/api/day-close/sessions/DCS-UI-1/approve', expect.objectContaining({ method: 'POST' }))
  })

  it('shows a shadcn Dialog when transfer is gated by an open prior day', async () => {
    sessionFactory = () =>
      adminSession({
        user: { value: warehouseUser },
        can: (permission: string) => warehouseUser.permissions.includes(permission),
      })
    api.mockImplementation(async (url: string, opts?: { method?: string }) => {
      if (url === '/api/inventory') {
        return {
          stock: [{ id: 'IL-2610-014', product: 'Bulk red', available: 100, qcStatus: 'Released', uom: 'L' }],
          tanks: [{ id: 'TNK-01', name: 'Tank 1', headroomL: 500 }],
        }
      }
      if (url === '/api/inventory/transfer' && opts?.method === 'POST') {
        throw Object.assign(new Error('Close day required'), {
          statusCode: 409,
          data: { code: 'block_ops', policy: 'block_ops' },
        })
      }
      if (url === '/api/day-close/policy') return { policy: 'block_ops', blocked: true }
      return {}
    })
    const page = await mountSuspended(TransferPage, { attachTo: document.body })
    await flushPromises()
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(document.body.innerHTML).toMatch(/data-slot="dialog"|Close day|waive/i)
    expect(api).toHaveBeenCalledWith('/api/inventory/transfer', expect.objectContaining({ method: 'POST' }))
  })

  it('lets a manager waive and unblock', async () => {
    sessionFactory = () =>
      adminSession({
        user: { value: supervisorUser },
        can: () => true,
      })
    api.mockImplementation(async (url: string, opts?: { method?: string }) => {
      if (url === '/api/day-close/review') {
        return { sessions: [{ ...session, status: 'submitted' }], incomplete: [{ id: 'DCS-PRIOR', status: 'open' }] }
      }
      if (url === '/api/day-close/sessions/DCS-PRIOR/waive' && opts?.method === 'POST') {
        return { session: { id: 'DCS-PRIOR', status: 'waived' } }
      }
      return { sessions: [] }
    })
    const page = await mountSuspended(ReviewPage)
    await flushPromises()
    await page.get('[data-testid="day-close-waive"]').trigger('click')
    await flushPromises()
    expect(api).toHaveBeenCalledWith('/api/day-close/sessions/DCS-PRIOR/waive', expect.objectContaining({ method: 'POST' }))
  })
})
