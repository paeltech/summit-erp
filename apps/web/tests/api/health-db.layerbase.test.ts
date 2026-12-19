import { beforeAll, describe, expect, it } from 'vitest'
import postgres from 'postgres'
import { apiFetch, loadWebEnv } from './http'

const REQUIRE_LAYERBASE = process.env.REQUIRE_LAYERBASE === 'true'

function hasLayerbase() {
  return Boolean(process.env.DATABASE_URL) && process.env.DEMO_MODE === 'false'
}

describe('Layerbase health matches erp_meta / erp_products', () => {
  beforeAll(() => {
    loadWebEnv()
    if (REQUIRE_LAYERBASE) process.env.DEMO_MODE = 'false'
  })

  it('fails the suite when DATABASE_URL is absent and Layerbase is required', () => {
    if (REQUIRE_LAYERBASE) {
      expect(hasLayerbase(), 'DATABASE_URL and DEMO_MODE=false are required for Layerbase close').toBe(true)
      return
    }
    // Documented local skip path for contributors without DB. Never close evidence.
    expect(typeof hasLayerbase()).toBe('boolean')
  })

  it('productCount and seedVersion match erp_meta / erp_products', async () => {
    if (!hasLayerbase()) {
      throw new Error(
        REQUIRE_LAYERBASE
          ? 'Layerbase close requires DATABASE_URL and DEMO_MODE=false; skipping is not allowed'
          : 'DATABASE_URL missing. Documented local skip: do not run this file without DB. Close evidence uses pnpm test:layerbase.',
      )
    }

    const sql = postgres(process.env.DATABASE_URL!, { max: 1, ssl: 'require', prepare: false })
    try {
      const meta = await sql<{ value: string }[]>`select value from erp_meta where key = 'seed_version' limit 1`
      const products = await sql<{ id: string }[]>`select id from erp_products`
      const res = await apiFetch('/api/health/db')
      expect(res.status).toBe(200)
      const body = (await res.json()) as {
        mode?: string
        productCount?: number
        seedVersion?: string | null
      }
      expect(body.mode).toBe('layerbase')
      expect(body.seedVersion).toBe(meta[0]?.value ?? null)
      expect(body.productCount).toBe(products.length)
      expect(products.length).toBeGreaterThan(0)
    } finally {
      await sql.end({ timeout: 2 })
    }
  })
})
