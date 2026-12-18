import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetchAs, ensureSignedIn, loadWebEnv, signIn } from './http'

describe('CMS publish API', () => {
  let adminCookie = ''
  let salesCookie = ''

  beforeAll(async () => {
    loadWebEnv()
    const admin = await signIn('admin@summit.local', 'summit123')
    expect(admin.cookie).toBeTruthy()
    adminCookie = admin.cookie
    const sales = await ensureSignedIn('sales@summit.local', 'summit123', 'Grace Lyimo')
    salesCookie = sales.cookie
  })

  it('GET /api/cms/products/:id returns locked ERP fields and CMS content', async () => {
    const res = await apiFetchAs(adminCookie, '/api/cms/products/p-red')
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      erp?: { brand?: string; vintage?: string; origin?: string; abv?: number; sku?: string; unitCost?: number }
      content?: { marketingDescription?: string }
    }
    expect(body.erp?.sku).toBe('SW-RED-750')
    expect(body.erp?.brand).toBeTruthy()
    expect(body.erp?.vintage).toBeTruthy()
    expect(body.erp).not.toHaveProperty('unitCost')
    expect(body.content).toBeTruthy()
  })

  it('PUT content rejects writes to locked wine attrs and sku', async () => {
    const res = await apiFetchAs(adminCookie, '/api/cms/products/p-red/content', {
      method: 'PUT',
      body: JSON.stringify({
        marketingDescription: 'Should save',
        brand: 'Hacked',
        vintage: '1999',
        origin: 'Nowhere',
        abv: 1,
        sku: 'NOPE',
      }),
    })
    expect(res.status).toBe(400)
  })

  it('POST preview returns a candidate DTO and does not change the snapshot', async () => {
    const before = await apiFetchAs(adminCookie, '/api/cms/products/p-red/snapshot')
    const beforeBody = before.status === 200 ? await before.json() : null
    const preview = await apiFetchAs(adminCookie, '/api/cms/products/p-red/preview', { method: 'POST' })
    expect(preview.status).toBe(200)
    const candidate = (await preview.json()) as { payload?: { sku?: string; unitCost?: number } }
    expect(candidate.payload?.sku).toBe('SW-RED-750')
    expect(candidate.payload).not.toHaveProperty('unitCost')
    const after = await apiFetchAs(adminCookie, '/api/cms/products/p-red/snapshot')
    if (!beforeBody) {
      expect(after.status).toBe(404)
    } else {
      expect(await after.json()).toEqual(beforeBody)
    }
  })

  it('POST publish without cms.publish returns 403', async () => {
    const res = await apiFetchAs(salesCookie, '/api/cms/products/p-red/publish', { method: 'POST' })
    expect(res.status).toBe(403)
  })

  it('rejects publish of draft p-noir with 400', async () => {
    const res = await apiFetchAs(adminCookie, '/api/cms/products/p-noir/publish', { method: 'POST' })
    expect(res.status).toBe(400)
  })

  it('publishes an approved wine product into a snapshot row', async () => {
    const save = await apiFetchAs(adminCookie, '/api/cms/products/p-red/content', {
      method: 'PUT',
      body: JSON.stringify({ marketingDescription: 'Published red blend' }),
    })
    expect(save.status).toBe(200)
    const res = await apiFetchAs(adminCookie, '/api/cms/products/p-red/publish', { method: 'POST' })
    expect(res.status).toBe(200)
    const snap = await apiFetchAs(adminCookie, '/api/cms/products/p-red/snapshot')
    expect(snap.status).toBe(200)
    const body = (await snap.json()) as { status?: string; payload?: { brand?: string; marketingDescription?: string; unitCost?: number } }
    expect(body.status).toBe('published')
    expect(body.payload?.brand).toBeTruthy()
    expect(body.payload).not.toHaveProperty('unitCost')
  })

  it('unpublish hides the product from published reads', async () => {
    const res = await apiFetchAs(adminCookie, '/api/cms/products/p-red/unpublish', { method: 'POST' })
    expect(res.status).toBe(200)
    const published = await apiFetchAs(adminCookie, '/api/cms/products/p-red/snapshot?published=1')
    expect(published.status).toBe(404)
  })
})
