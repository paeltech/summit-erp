import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetchAs, loadWebEnv, signIn, workerBaseUrl } from '../api/http'

describe('Worker preview wine product round-trip', () => {
  beforeAll(() => {
    loadWebEnv()
  })

  it('creates and reloads wine attrs against pnpm preview', async () => {
    expect(process.env.DEMO_MODE).toBe('false')
    const base = workerBaseUrl()
    const session = await signIn('admin@summit.local', 'summit123', base)
    expect(session.cookie).toBeTruthy()

    const sku = `SW-WK-${Date.now()}`
    const created = await apiFetchAs(
      session.cookie,
      '/api/entities/products',
      {
        method: 'POST',
        body: JSON.stringify({
          sku,
          name: 'Worker Red',
          family: 'wine',
          itemType: 'finished_good',
          uom: 'btl',
          fillMl: 750,
          brand: 'Summit Reserve Wine',
          vintage: '2026',
          origin: 'Tanzania',
          abv: 13.8,
          status: 'draft',
        }),
      },
      base,
    )
    expect(created.status).toBe(200)
    const payload = (await created.json()) as { entity?: { id?: string } }
    expect(payload.entity?.id).toBeTruthy()

    const detail = await apiFetchAs(session.cookie, `/api/products/${payload.entity!.id}`, {}, base)
    expect(detail.status).toBe(200)
    const body = (await detail.json()) as {
      product?: { brand?: string; vintage?: string; origin?: string; abv?: number }
    }
    expect(body.product?.brand).toBe('Summit Reserve Wine')
    expect(body.product?.vintage).toBe('2026')
    expect(body.product?.origin).toBe('Tanzania')
    expect(body.product?.abv).toBe(13.8)
  }, 180_000)
})
