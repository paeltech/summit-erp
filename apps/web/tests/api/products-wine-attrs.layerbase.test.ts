import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetchAs, loadWebEnv, signIn } from './http'
import { clearStoreCache, ensureStore } from '../../server/domain/store'

const REQUIRE_LAYERBASE = process.env.REQUIRE_LAYERBASE === 'true'

function hasLayerbase() {
  return Boolean(process.env.DATABASE_URL) && process.env.DEMO_MODE === 'false'
}

describe('Layerbase wine product persistence', () => {
  beforeAll(() => {
    loadWebEnv()
    if (REQUIRE_LAYERBASE) process.env.DEMO_MODE = 'false'
  })

  it('fails the suite when DATABASE_URL is absent and Layerbase is required', () => {
    if (REQUIRE_LAYERBASE) {
      expect(hasLayerbase(), 'DATABASE_URL and DEMO_MODE=false are required for Layerbase close').toBe(true)
      return
    }
    expect(typeof hasLayerbase()).toBe('boolean')
  })

  it('creates a wine product, persists, clears cache, and reloads attrs', async () => {
    if (!hasLayerbase()) {
      throw new Error(
        REQUIRE_LAYERBASE
          ? 'Layerbase close requires DATABASE_URL and DEMO_MODE=false; skipping is not allowed'
          : 'DATABASE_URL missing. Documented local skip: do not run this file without DB. Close evidence uses pnpm test:layerbase.',
      )
    }

    const session = await signIn('admin@summit.local', 'summit123')
    expect(session.cookie).toBeTruthy()
    const sku = `SW-LB-${Date.now()}`
    const created = await apiFetchAs(session.cookie, '/api/entities/products', {
      method: 'POST',
      body: JSON.stringify({
        sku,
        name: 'Layerbase Red',
        family: 'wine',
        itemType: 'finished_good',
        uom: 'btl',
        fillMl: 750,
        brand: 'Summit Reserve Wine',
        vintage: '2026',
        origin: 'Tanzania',
        abv: 14.1,
        status: 'draft',
      }),
    })
    expect(created.status).toBe(200)
    const payload = (await created.json()) as { entity?: { id?: string } }
    const id = payload.entity?.id
    expect(id).toBeTruthy()

    clearStoreCache()
    const reloaded = await ensureStore()
    const product = reloaded.products.find((p) => p.id === id)
    expect(product?.sku).toBe(sku)
    expect(product?.brand).toBe('Summit Reserve Wine')
    expect(product?.vintage).toBe('2026')
    expect(product?.origin).toBe('Tanzania')
    expect(product?.abv).toBe(14.1)

    const detail = await apiFetchAs(session.cookie, `/api/products/${id}`)
    expect(detail.status).toBe(200)
    const body = (await detail.json()) as { product?: { brand?: string; abv?: number } }
    expect(body.product?.brand).toBe('Summit Reserve Wine')
    expect(body.product?.abv).toBe(14.1)
  }, 180_000)
})
