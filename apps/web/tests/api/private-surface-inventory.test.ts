import { describe, expect, it } from 'vitest'
import { apiFetch, loadWebEnv } from './http'

loadWebEnv()

/** Current private routes from API_DOCUMENTATION §2 plus representative siblings. */
const CURRENT_PRIVATE_ROUTES: Array<{ method: string; path: string; area: string }> = [
  { method: 'GET', path: '/api/products', area: 'products' },
  { method: 'GET', path: '/api/products/p-red', area: 'products' },
  { method: 'GET', path: '/api/inventory', area: 'inventory' },
  { method: 'POST', path: '/api/inventory/transfer', area: 'inventory' },
  { method: 'GET', path: '/api/production', area: 'production' },
  { method: 'POST', path: '/api/production/work-orders', area: 'production' },
  { method: 'GET', path: '/api/crm', area: 'CRM' },
  { method: 'GET', path: '/api/finance', area: 'finance' },
  { method: 'GET', path: '/api/workforce', area: 'workforce' },
  { method: 'GET', path: '/api/admin', area: 'admin' },
  { method: 'GET', path: '/api/admin/roles', area: 'admin' },
  { method: 'GET', path: '/api/quality', area: 'production' },
  { method: 'GET', path: '/api/procurement', area: 'inventory' },
  { method: 'GET', path: '/api/fulfillment', area: 'CRM' },
  { method: 'GET', path: '/api/analytics', area: 'admin' },
]

/** Future private surfaces that must never be public. 404 is acceptable until later phases add them. */
const FUTURE_DENY_ROUTES = [
  '/api/hr/employees',
  '/api/hr/employees/e-1/payroll',
  '/api/hr/jobs',
  '/api/hr/attendance',
  '/api/hr/leave',
  '/api/day-close/sessions/mine',
  '/api/day-close/review',
  '/api/day-close/policy',
]

function isDenied(status: number) {
  return status === 401 || status === 403 || status === 302 || status === 303 || status === 307
}

describe('private API surface inventory', () => {
  it('lists products, inventory, production, CRM, finance, workforce, and admin', () => {
    const areas = new Set(CURRENT_PRIVATE_ROUTES.map((r) => r.area))
    expect(areas).toEqual(
      new Set(['products', 'inventory', 'production', 'CRM', 'finance', 'workforce', 'admin']),
    )
  })

  it.each(CURRENT_PRIVATE_ROUTES)(
    '$method $path requires a session (401/redirect without cookie)',
    async ({ method, path }) => {
      const res = await apiFetch(path, { method })
      expect(isDenied(res.status), `${method} ${path} returned ${res.status}`).toBe(true)
    },
  )

  it.each(FUTURE_DENY_ROUTES)('%s is absent or session-gated (never a public 200)', async (path) => {
    const res = await apiFetch(path)
    expect(res.status === 404 || isDenied(res.status), `${path} returned ${res.status}`).toBe(true)
    expect(res.status).not.toBe(200)
  })
})
