import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetchAs, ensureSignedIn, loadWebEnv } from './http'

const REQUIRE_LAYERBASE = process.env.REQUIRE_LAYERBASE === 'true'

function hasLayerbase() {
  return Boolean(process.env.DATABASE_URL) && process.env.DEMO_MODE === 'false'
}

describe('Layerbase work order create persistence', () => {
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

  it('creates a work order and reads it back from production', async () => {
    if (!hasLayerbase()) {
      throw new Error(
        REQUIRE_LAYERBASE
          ? 'Layerbase close requires DATABASE_URL and DEMO_MODE=false; skipping is not allowed'
          : 'DATABASE_URL missing. Documented local skip: do not run this file without DB. Close evidence uses pnpm test:layerbase.',
      )
    }

    const session = await ensureSignedIn('production@summit.local', 'summit123', 'Peter Mushi')
    expect(session.cookie).toBeTruthy()
    const description = `LB WO ${Date.now()}`
    const created = await apiFetchAs(session.cookie, '/api/production/work-orders', {
      method: 'POST',
      body: JSON.stringify({
        productId: 'p-white',
        definitionId: 'WD-WHT-1',
        targetQty: 900,
        description,
      }),
    })
    expect(created.status).toBe(200)
    const id = ((await created.json()) as { workOrder?: { id?: string } }).workOrder?.id
    expect(id).toBeTruthy()

    const listed = await apiFetchAs(session.cookie, '/api/production?range=all')
    expect(listed.status).toBe(200)
    const row = ((await listed.json()) as { workOrders?: Array<{ id: string; description?: string; status?: string }> }).workOrders?.find(
      (item) => item.id === id,
    )
    expect(row?.description).toBe(description)
    expect(row?.status).toBe('Draft')
  }, 60_000)
})
