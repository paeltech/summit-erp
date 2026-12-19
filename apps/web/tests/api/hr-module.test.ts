import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetchAs, ensureSignedIn, loadWebEnv, signIn } from './http'

const HR_PATHS = [
  '/api/hr/employees',
  '/api/hr/jobs',
  '/api/hr/attendance',
  '/api/hr/attendance/exceptions',
  '/api/hr/leave',
  '/api/hr/day-close/templates',
]

describe('HR module API', () => {
  let adminCookie = ''
  let hrCookie = ''
  let salesCookie = ''
  let cmsCookie = ''

  beforeAll(async () => {
    loadWebEnv()
    const admin = await signIn('admin@summit.local', 'summit123')
    expect(admin.cookie).toBeTruthy()
    adminCookie = admin.cookie
    hrCookie = (await ensureSignedIn('hr@summit.local', 'summit123', 'Joyce Mushi')).cookie
    salesCookie = (await ensureSignedIn('sales@summit.local', 'summit123', 'Grace Lyimo')).cookie
    cmsCookie = (await ensureSignedIn('cms@summit.local', 'summit123', 'CMS Editor')).cookie
  })

  it('creates an unlinked employee', async () => {
    const res = await apiFetchAs(hrCookie, '/api/hr/employees', {
      method: 'POST',
      body: JSON.stringify({
        name: `Unlinked ${Date.now()}`,
        department: 'Production',
        shift: 'Day A',
      }),
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { employee?: { attendanceOnly?: boolean; linkedUserId?: string } }
    expect(body.employee?.attendanceOnly).toBe(true)
    expect(body.employee?.linkedUserId).toBeFalsy()
  })

  it('updates dayBoundary on an employee', async () => {
    const created = await apiFetchAs(hrCookie, '/api/hr/employees', {
      method: 'POST',
      body: JSON.stringify({
        name: `Boundary ${Date.now()}`,
        department: 'Warehouse',
        shift: 'Day A',
        closesDays: true,
        dayBoundary: { kind: 'calendar', timezone: 'Africa/Dar_es_Salaam' },
      }),
    })
    expect(created.status).toBe(200)
    const id = ((await created.json()) as { employee: { id: string } }).employee.id
    const updated = await apiFetchAs(hrCookie, `/api/hr/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        dayBoundary: { kind: 'shift', timezone: 'Africa/Dar_es_Salaam', shiftId: 'Day A' },
      }),
    })
    expect(updated.status).toBe(200)
    const body = (await updated.json()) as { employee: { dayBoundary?: { kind?: string; shiftId?: string } } }
    expect(body.employee.dayBoundary?.kind).toBe('shift')
    expect(body.employee.dayBoundary?.shiftId).toBe('Day A')
  })

  it('returns 403 for payroll without payroll permission', async () => {
    const created = await apiFetchAs(hrCookie, '/api/hr/employees', {
      method: 'POST',
      body: JSON.stringify({
        name: `Payroll ${Date.now()}`,
        department: 'Finance',
        payroll: { nationalId: 'TZ-API', bankAccount: '9988', salary: 900000 },
      }),
    })
    const id = ((await created.json()) as { employee: { id: string } }).employee.id
    const denied = await apiFetchAs(salesCookie, `/api/hr/employees/${id}/payroll`)
    expect(denied.status).toBe(403)
    const allowed = await apiFetchAs(hrCookie, `/api/hr/employees/${id}/payroll`)
    expect(allowed.status).toBe(200)
    const payroll = (await allowed.json()) as { payroll?: { nationalId?: string } }
    expect(payroll.payroll?.nationalId).toBe('TZ-API')
  })

  it('requires hr.leave.approve to approve leave', async () => {
    const employees = await apiFetchAs(hrCookie, '/api/hr/employees')
    const employeeId = ((await employees.json()) as { employees: Array<{ id: string }> }).employees[0]?.id
    const requested = await apiFetchAs(hrCookie, '/api/hr/leave', {
      method: 'POST',
      body: JSON.stringify({
        employeeId,
        from: '2026-12-28',
        to: '2026-12-28',
        reason: 'Clinic',
      }),
    })
    expect(requested.status).toBe(200)
    const leaveId = ((await requested.json()) as { leave: { id: string } }).leave.id
    const denied = await apiFetchAs(salesCookie, `/api/hr/leave/${leaveId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ action: 'approve' }),
    })
    expect(denied.status).toBe(403)
    const approved = await apiFetchAs(hrCookie, `/api/hr/leave/${leaveId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ action: 'approve' }),
    })
    expect(approved.status).toBe(200)
  })

  it('returns 403 for CMS editor on all /api/hr routes', async () => {
    for (const path of HR_PATHS) {
      const res = await apiFetchAs(cmsCookie, path)
      expect(res.status, path).toBe(403)
    }
  })

  it('keeps GET /api/workforce available without 500', async () => {
    const res = await apiFetchAs(adminCookie, '/api/workforce')
    expect(res.status).toBe(200)
    const body = (await res.json()) as { employees?: unknown[] }
    expect(Array.isArray(body.employees)).toBe(true)
  })
})
