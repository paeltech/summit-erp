import { describe, expect, it } from 'vitest'

const BASE = process.env.PUBLIC_API_BASE || 'http://127.0.0.1:8788'
const FORBIDDEN = /unitCost|physical|recipe|bom|payroll|dayClose|accountId/

async function get(path: string, origin?: string) {
  return fetch(`${BASE}${path}`, {
    headers: origin ? { origin } : undefined,
  })
}

describe('public API worker surface', () => {
  it('lists only published snapshots as allowlisted DTOs', async () => {
    const res = await get('/v1/products', 'https://www.summitwine.com')
    expect(res.status).toBe(200)
    expect(res.headers.get('access-control-allow-origin')).toBe('https://www.summitwine.com')
    const body = (await res.json()) as { products?: Array<Record<string, unknown>> }
    expect(Array.isArray(body.products)).toBe(true)
    expect(JSON.stringify(body)).not.toMatch(FORBIDDEN)
    for (const product of body.products || []) {
      expect(product).not.toHaveProperty('unitCost')
      expect(product).toHaveProperty('sku')
      expect(product).toHaveProperty('publishVersion')
    }
  })

  it('returns 404 for unpublished or unknown products', async () => {
    const missing = await get('/v1/products/does-not-exist')
    expect(missing.status).toBe(404)
    const unpublished = await get('/v1/products/p-noir')
    expect(unpublished.status).toBe(404)
  })

  it('validates enquiries and does not leak other customers', async () => {
    const invalid = await fetch(`${BASE}/v1/enquiries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://www.summitwine.com' },
      body: JSON.stringify({ name: '', email: 'not-an-email', message: '' }),
    })
    expect(invalid.status).toBe(400)

    const ok = await fetch(`${BASE}/v1/enquiries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://www.summitwine.com' },
      body: JSON.stringify({
        name: 'Asha Mrema',
        email: 'asha@example.com',
        message: 'Wholesale availability for Red Blend',
        company: 'Mrema Hotels',
      }),
    })
    expect(ok.status).toBe(201)
    const body = (await ok.json()) as Record<string, unknown>
    expect(body.id).toBeTruthy()
    expect(JSON.stringify(body)).not.toMatch(/accountId|customer|lead_id|email/)
    expect(body).not.toHaveProperty('email')
    expect(body).not.toHaveProperty('records')
  })

  it('rate limits enquiry posts', async () => {
    let limited = false
    for (let i = 0; i < 12; i += 1) {
      const res = await fetch(`${BASE}/v1/enquiries`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://www.summitwine.com',
          'x-forwarded-for': '203.0.113.50',
        },
        body: JSON.stringify({
          name: 'Rate Limit',
          email: `rate${i}@example.com`,
          message: 'Please call me about wholesale pricing.',
        }),
      })
      if (res.status === 429) {
        limited = true
        break
      }
    }
    expect(limited).toBe(true)
  })

  it('denies private admin routes on the public Worker', async () => {
    for (const path of [
      '/api/products',
      '/api/inventory',
      '/api/finance',
      '/api/workforce',
      '/api/hr/employees',
      '/api/hr/employees/EMP-01/payroll',
      '/api/hr/jobs',
      '/api/hr/leave',
      '/api/day-close/sessions/mine',
      '/api/day-close/review',
      '/api/day-close/policy',
      '/api/crm',
    ]) {
      const res = await get(path)
      expect(res.status, path).toBe(404)
    }
  })

  it('does not treat the admin host as an allowed browser origin', async () => {
    const res = await get('/v1/products', 'https://erp.summitwine.com')
    expect(res.headers.get('access-control-allow-origin')).not.toBe('https://erp.summitwine.com')
  })
})
