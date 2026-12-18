import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetch, apiFetchAs, ensureSignedIn, loadWebEnv, signIn } from './http'

const wineBody = {
  sku: `SW-API-${Date.now()}`,
  name: 'API Red Blend',
  family: 'wine',
  itemType: 'finished_good',
  uom: 'btl',
  fillMl: 750,
  brand: 'Summit Reserve Wine',
  vintage: '2026',
  origin: 'Tanzania',
  abv: 13.5,
  status: 'draft',
}

describe('product wine attrs API', () => {
  let adminCookie = ''

  beforeAll(async () => {
    loadWebEnv()
    const session = await signIn('admin@summit.local', 'summit123')
    expect(session.status).toBeLessThan(400)
    expect(session.cookie).toBeTruthy()
    adminCookie = session.cookie
  })

  it('POST /api/entities/products with wine attrs round-trips on GET /api/products/:id', async () => {
    const created = await apiFetchAs(adminCookie, '/api/entities/products', {
      method: 'POST',
      body: JSON.stringify(wineBody),
    })
    expect(created.status).toBe(200)
    const payload = (await created.json()) as { entity?: { id?: string } }
    expect(payload.entity?.id).toBeTruthy()

    const detail = await apiFetchAs(adminCookie, `/api/products/${payload.entity!.id}`)
    expect(detail.status).toBe(200)
    const body = (await detail.json()) as {
      product?: { brand?: string; vintage?: string; origin?: string; abv?: number; unitCost?: number }
    }
    expect(body.product?.brand).toBe('Summit Reserve Wine')
    expect(body.product?.vintage).toBe('2026')
    expect(body.product?.origin).toBe('Tanzania')
    expect(body.product?.abv).toBe(13.5)
  })

  it('rejects invalid ABV with 400', async () => {
    const res = await apiFetchAs(adminCookie, '/api/entities/products', {
      method: 'POST',
      body: JSON.stringify({ ...wineBody, sku: `SW-BAD-${Date.now()}`, abv: 140 }),
    })
    expect(res.status).toBe(400)
  })

  it('rejects unauthenticated product create with 401', async () => {
    const res = await apiFetch('/api/entities/products', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(wineBody),
    })
    expect(res.status).toBe(401)
  })

  it('rejects create from a role without inventory.transfer', async () => {
    const sales = await ensureSignedIn('sales@summit.local', 'summit123', 'Grace Lyimo')
    expect(sales.cookie).toBeTruthy()
    const res = await apiFetchAs(sales.cookie, '/api/entities/products', {
      method: 'POST',
      body: JSON.stringify({ ...wineBody, sku: `SW-SALES-${Date.now()}` }),
    })
    expect(res.status).toBe(403)
  })
})
