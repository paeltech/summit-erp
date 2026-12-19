import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetch, apiFetchAs, ensureSignedIn, loadWebEnv, signIn } from './http'

describe('day-close API', () => {
  let adminCookie = ''
  let operatorCookie = ''
  let supervisorCookie = ''
  let warehouseCookie = ''
  let cmsCookie = ''

  beforeAll(async () => {
    loadWebEnv()
    adminCookie = (await signIn('admin@summit.local', 'summit123')).cookie
    operatorCookie = (await ensureSignedIn('operator@summit.local', 'summit123', 'Rehema Kyara')).cookie
    supervisorCookie = (await ensureSignedIn('production@summit.local', 'summit123', 'Peter Mushi')).cookie
    warehouseCookie = (await ensureSignedIn('warehouse@summit.local', 'summit123', 'Lightness Shao')).cookie
    cmsCookie = (await ensureSignedIn('cms@summit.local', 'summit123', 'CMS Editor')).cookie
    expect(adminCookie).toBeTruthy()
  })

  it('returns block_ops policy', async () => {
    const res = await apiFetchAs(operatorCookie, '/api/day-close/policy')
    expect(res.status).toBe(200)
    const body = (await res.json()) as { policy?: string }
    expect(body.policy).toBe('block_ops')
  })

  it('opens, submits, and lists the session for supervisor review', async () => {
    const opened = await apiFetchAs(operatorCookie, '/api/day-close/sessions', { method: 'POST', body: '{}' })
    expect(opened.status).toBe(200)
    const session = ((await opened.json()) as { session: { id: string; status: string; lines: unknown[] } }).session
    expect(session.status).toMatch(/open|in_progress/)
    expect(session.lines.length).toBeGreaterThan(0)

    const submitted = await apiFetchAs(operatorCookie, `/api/day-close/sessions/${session.id}/submit`, {
      method: 'POST',
      body: '{}',
    })
    expect(submitted.status).toBe(200)
    expect(((await submitted.json()) as { session: { status: string } }).session.status).toBe('submitted')

    const denied = await apiFetchAs(operatorCookie, `/api/day-close/sessions/${session.id}/approve`, {
      method: 'POST',
      body: '{}',
    })
    expect(denied.status).toBe(403)

    const review = await apiFetchAs(supervisorCookie, '/api/day-close/review')
    expect(review.status).toBe(200)
    const queue = ((await review.json()) as { sessions: Array<{ id: string }> }).sessions
    expect(queue.some((row) => row.id === session.id)).toBe(true)
  })

  it('gates transfer and production when a prior day is incomplete', async () => {
    const prior = await apiFetchAs(warehouseCookie, '/api/day-close/sessions', {
      method: 'POST',
      body: JSON.stringify({ at: '2026-12-18T10:00:00.000Z' }),
    })
    expect(prior.status).toBe(200)

    const transfer = await apiFetchAs(warehouseCookie, '/api/inventory/transfer', {
      method: 'POST',
      body: JSON.stringify({
        lotId: 'IL-2610-014',
        tankId: 'TNK-01',
        litres: 1,
        idempotencyKey: `gate-xfer-${Date.now()}`,
      }),
    })
    expect([409, 423]).toContain(transfer.status)
    const transferBody = (await transfer.json()) as { data?: { code?: string }; code?: string }
    expect(JSON.stringify(transferBody)).toMatch(/close|block_ops|prior/i)

    const operatorPrior = await apiFetchAs(operatorCookie, '/api/day-close/sessions', {
      method: 'POST',
      body: JSON.stringify({ at: '2026-12-18T10:00:00.000Z' }),
    })
    expect(operatorPrior.status).toBe(200)

    const execute = await apiFetchAs(operatorCookie, '/api/production/execute', {
      method: 'POST',
      body: JSON.stringify({
        workOrderId: 'WO-2610-04',
        tankId: 'TNK-01',
        actualLitres: 1,
        idempotencyKey: `gate-exec-${Date.now()}`,
      }),
    })
    expect([409, 423]).toContain(execute.status)

    const supervisorPrior = await apiFetchAs(supervisorCookie, '/api/day-close/sessions', {
      method: 'POST',
      body: JSON.stringify({ at: '2026-12-18T10:00:00.000Z' }),
    })
    expect(supervisorPrior.status).toBe(200)

    const release = await apiFetchAs(supervisorCookie, '/api/workflows/transition', {
      method: 'POST',
      body: JSON.stringify({ machine: 'workOrder', id: 'WO-2610-05', action: 'release' }),
    })
    expect([409, 423]).toContain(release.status)
  })

  it('lets login succeed while a prior day is incomplete', async () => {
    const login = await signIn('operator@summit.local', 'summit123')
    expect(login.cookie).toBeTruthy()
    const session = await apiFetchAs(login.cookie, '/api/session')
    expect(session.status).toBe(200)
  })

  it('returns 403 for CMS editor on day-close routes', async () => {
    for (const path of ['/api/day-close/sessions/mine', '/api/day-close/review', '/api/day-close/policy', '/api/day-close/templates']) {
      const res = await apiFetchAs(cmsCookie, path)
      expect(res.status, path).toBe(403)
    }
  })

  it('does not expose day-close on the public worker', async () => {
    const res = await apiFetch('/api/day-close/sessions/mine', {}, 'http://127.0.0.1:8788')
    expect(res.status).toBe(404)
  })
})
