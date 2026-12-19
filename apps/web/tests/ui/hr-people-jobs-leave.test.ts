import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { clearNuxtData } from '#app'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import HrPage from '../../app/pages/run-and-improve/hr/index.vue'
import AppSidebar from '../../app/components/shell/AppSidebar.vue'
import { adminSession } from './helpers'

const { api } = vi.hoisted(() => ({ api: vi.fn() }))

const hrUser = {
  id: 'u-hr',
  email: 'hr@summit.local',
  name: 'Joyce Mushi',
  role: 'hr',
  facilityId: 'fac-moshi',
  permissions: ['workforce.write', 'hr.read', 'hr.write', 'hr.leave.approve', 'hr.payroll.read', 'hr.payroll.write'],
}

const salesUser = {
  id: 'u-sales',
  email: 'sales@summit.local',
  name: 'Grace Lyimo',
  role: 'sales',
  facilityId: 'fac-moshi',
  permissions: ['crm.read', 'crm.write', 'analytics.read'],
}

const cmsUser = {
  id: 'u-cms',
  email: 'cms@summit.local',
  name: 'CMS Editor',
  role: 'cms_editor',
  facilityId: 'fac-moshi',
  permissions: ['cms.read', 'cms.write', 'cms.publish'],
}

let sessionFactory = () =>
  adminSession({
    user: { value: hrUser },
    can: (permission: string) => hrUser.permissions.includes(permission),
  })

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () => sessionFactory())

const employees = [
  {
    id: 'EMP-UNLINKED',
    name: 'Neema Unlinked',
    department: 'Production',
    shift: 'Day A',
    attendanceOnly: true,
    jobId: '',
    dayBoundary: { kind: 'calendar', timezone: 'Africa/Dar_es_Salaam' },
  },
]
const jobs = [{ id: 'JOB-OP', title: 'Bottling operator', defaultRoleId: 'operator', dayCloseTemplateId: 'DCT-PROD' }]
const leave = [{ id: 'LV-1', employeeId: 'EMP-UNLINKED', status: 'requested', from: '2026-12-21', to: '2026-12-22', reason: 'Family' }]
const attendance: Array<Record<string, unknown>> = []

beforeEach(() => {
  clearNuxtData()
  api.mockReset()
  sessionFactory = () =>
    adminSession({
      user: { value: hrUser },
      can: (permission: string) => hrUser.permissions.includes(permission),
    })
  api.mockImplementation(async (url: string, opts?: { method?: string; body?: Record<string, unknown> }) => {
    const method = (opts?.method || 'GET').toUpperCase()
    if (url === '/api/hr/employees' && method === 'GET') return { employees, canViewPayroll: sessionFactory().can('hr.payroll.read') }
    if (url === '/api/hr/employees' && method === 'POST') {
      const created = {
        id: 'EMP-NEW',
        name: String(opts?.body?.name || ''),
        department: String(opts?.body?.department || ''),
        shift: String(opts?.body?.shift || ''),
        attendanceOnly: true,
        jobId: String(opts?.body?.jobId || ''),
        dayBoundary: opts?.body?.dayBoundary,
      }
      employees.push(created as (typeof employees)[0])
      return { employee: created }
    }
    if (url.startsWith('/api/hr/employees/') && method === 'PUT') {
      Object.assign(employees[0]!, opts?.body || {})
      return { employee: employees[0] }
    }
    if (url === '/api/hr/jobs') return { jobs }
    if (url === '/api/hr/leave' && method === 'GET') return { leave }
    if (url === '/api/hr/leave' && method === 'POST') {
      const created = { id: 'LV-NEW', status: 'requested', ...(opts?.body || {}) }
      leave.push(created as (typeof leave)[0])
      return { leave: created }
    }
    if (url === '/api/hr/leave/LV-1/approve' && method === 'POST') {
      leave[0]!.status = 'approved'
      return { leave: leave[0] }
    }
    if (url === '/api/hr/attendance' && method === 'GET') return { attendance }
    if (url === '/api/hr/attendance' && method === 'POST') {
      attendance.push({ id: 'ATT-1', ...(opts?.body || {}) })
      return { attendance: attendance[0] }
    }
    throw new Error(`Unhandled UI api mock: ${method} ${url}`)
  })
})

describe('HR people jobs leave UI', () => {
  it('lets HR create an unlinked employee, set day boundary, assign job, record attendance, and approve leave', async () => {
    const wrapper = await mountSuspended(HrPage, { attachTo: document.body })
    await flushPromises()
    const html = wrapper.html()
    expect(html).toMatch(/data-slot="table"|<table/i)
    expect(wrapper.text()).toMatch(/attendance only/i)
    expect(wrapper.find('[data-slot="select"], select').exists()).toBe(true)

    await wrapper.get('[data-testid="hr-create-employee"]').trigger('click')
    await flushPromises()
    expect(document.body.innerHTML).toMatch(/data-slot="dialog"|New employee/i)
    const name = document.body.querySelector('[data-testid="hr-employee-name"]') as HTMLInputElement
    name.value = 'Asha Attendance'
    name.dispatchEvent(new Event('input', { bubbles: true }))
    const department = document.body.querySelector('[data-testid="hr-employee-department"]') as HTMLInputElement
    department.value = 'Warehouse'
    department.dispatchEvent(new Event('input', { bubbles: true }))
    ;(document.body.querySelector('[data-testid="hr-employee-save"]') as HTMLButtonElement).click()
    await flushPromises()
    expect(api).toHaveBeenCalledWith('/api/hr/employees', expect.objectContaining({ method: 'POST' }))

    await wrapper.get('[data-testid="hr-day-boundary-kind"]').setValue('shift')
    await wrapper.get('[data-testid="hr-save-boundary"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-testid="hr-assign-job"]').setValue('JOB-OP')
    await wrapper.get('[data-testid="hr-save-job"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-testid="hr-record-attendance"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-testid="hr-approve-leave"]').trigger('click')
    await flushPromises()

    expect(api).toHaveBeenCalledWith(expect.stringMatching(/\/api\/hr\/employees\//), expect.objectContaining({ method: 'PUT' }))
    expect(api).toHaveBeenCalledWith('/api/hr/attendance', expect.objectContaining({ method: 'POST' }))
    expect(api).toHaveBeenCalledWith('/api/hr/leave/LV-1/approve', expect.objectContaining({ method: 'POST' }))
    expect(wrapper.html()).not.toMatch(/border-l-|border-l\[/)
  })

  it('hides payroll fields for a role without payroll permission', async () => {
    sessionFactory = () =>
      adminSession({
        user: { value: salesUser },
        can: (permission: string) => salesUser.permissions.includes(permission),
      })
    api.mockImplementation(async (url: string) => {
      if (url === '/api/hr/employees') {
        return {
          employees: [{ id: 'EMP-01', name: 'Juma Kileo', department: 'Warehouse', shift: 'Day A' }],
          canViewPayroll: false,
        }
      }
      if (url === '/api/hr/jobs') return { jobs: [] }
      if (url === '/api/hr/leave') return { leave: [] }
      if (url === '/api/hr/attendance') return { attendance: [] }
      throw new Error(`Unhandled UI api mock: ${url}`)
    })
    const wrapper = await mountSuspended(HrPage)
    await flushPromises()
    expect(wrapper.text()).not.toMatch(/salary|national id|bank account|payroll/i)
  })

  it('does not show HR nav to the CMS editor', async () => {
    sessionFactory = () =>
      adminSession({
        user: { value: cmsUser },
        can: (permission: string) => cmsUser.permissions.includes(permission),
      })
    const wrapper = await mountSuspended(AppSidebar)
    expect(wrapper.text()).not.toMatch(/Workforce|HR|People/)
    expect(wrapper.text()).toContain('CMS')
  })
})
