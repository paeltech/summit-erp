import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetch, apiFetchAs, ensureSignedIn, loadWebEnv, signIn } from './http'

describe('work order create API', () => {
  let adminCookie = ''
  let managerCookie = ''
  let operatorCookie = ''
  let salesCookie = ''

  beforeAll(async () => {
    loadWebEnv()
    adminCookie = (await signIn('admin@summit.local', 'summit123')).cookie
    managerCookie = (await ensureSignedIn('production@summit.local', 'summit123', 'Peter Mushi')).cookie
    operatorCookie = (await ensureSignedIn('operator@summit.local', 'summit123', 'Rehema Kyara')).cookie
    salesCookie = (await ensureSignedIn('sales@summit.local', 'summit123', 'Grace Lyimo')).cookie
    expect(adminCookie).toBeTruthy()
  })

  it('creates a Draft work order with product description, target measure, and BOM units', async () => {
    const created = await apiFetchAs(managerCookie, '/api/production/work-orders', {
      method: 'POST',
      body: JSON.stringify({
        productId: 'p-red',
        definitionId: 'WD-RED-1',
        targetQty: 1200,
        description: 'API red blend fill',
      }),
    })
    expect(created.status).toBe(200)
    const body = (await created.json()) as {
      workOrder?: {
        id?: string
        status?: string
        description?: string
        targetLitres?: number
        uom?: string
        inputs?: Array<{ productId: string; plannedQty: number; uom: string }>
        outputs?: Array<{ productId: string; plannedQty: number; uom: string }>
      }
    }
    expect(body.workOrder?.id).toMatch(/^WO-/)
    expect(body.workOrder?.status).toBe('Draft')
    expect(body.workOrder?.description).toBe('API red blend fill')
    expect(body.workOrder?.targetLitres).toBe(1200)
    expect(body.workOrder?.uom).toBe('L')
    expect(body.workOrder?.inputs?.some((row) => row.productId === 'm-bulk-red' && row.uom === 'L')).toBe(true)
    expect(body.workOrder?.outputs?.some((row) => row.productId === 'p-red' && row.uom === 'L')).toBe(true)

    const listed = await apiFetchAs(managerCookie, '/api/production?range=all')
    expect(listed.status).toBe(200)
    const production = (await listed.json()) as {
      workOrders?: Array<{ id: string; description?: string; product?: string; measure?: string; date?: string }>
      createableProducts?: Array<{ id: string; name: string; uom: string }>
    }
    const row = production.workOrders?.find((item) => item.id === body.workOrder?.id)
    expect(row?.description).toBe('API red blend fill')
    expect(row?.product).toBe('Summit Reserve Wine – Red Blend')
    expect(row?.measure).toBe('litres')
    expect(row?.date).toBeTruthy()
    expect(production.createableProducts?.some((item) => item.id === 'p-red' && item.uom === 'L')).toBe(true)
  })

  it('rejects unauthenticated create with 401', async () => {
    const res = await apiFetch('/api/production/work-orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId: 'p-red', definitionId: 'WD-RED-1', targetQty: 100 }),
    })
    expect([401, 302, 303, 307]).toContain(res.status)
  })

  it('denies create for operator and sales roles', async () => {
    const payload = JSON.stringify({ productId: 'p-red', definitionId: 'WD-RED-1', targetQty: 100 })
    const operator = await apiFetchAs(operatorCookie, '/api/production/work-orders', {
      method: 'POST',
      body: payload,
    })
    expect(operator.status).toBe(403)
    const sales = await apiFetchAs(salesCookie, '/api/production/work-orders', {
      method: 'POST',
      body: payload,
    })
    expect(sales.status).toBe(403)
  })

  it('returns 400 for an invalid product or target', async () => {
    const badProduct = await apiFetchAs(adminCookie, '/api/production/work-orders', {
      method: 'POST',
      body: JSON.stringify({ productId: 'm-sugar', definitionId: 'WD-JUICE-1', targetQty: 50 }),
    })
    expect(badProduct.status).toBe(400)
    const badTarget = await apiFetchAs(adminCookie, '/api/production/work-orders', {
      method: 'POST',
      body: JSON.stringify({ productId: 'p-red', definitionId: 'WD-RED-1', targetQty: -4 }),
    })
    expect(badTarget.status).toBe(400)
  })
})
