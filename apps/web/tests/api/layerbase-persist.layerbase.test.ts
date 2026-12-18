import { beforeAll, describe, expect, it } from 'vitest'
import postgres from 'postgres'
import { loadWebEnv } from './http'
import { clearStoreCache, ensureStore, persistStore } from '../../server/domain/store'

const REQUIRE_LAYERBASE = process.env.REQUIRE_LAYERBASE === 'true'

function hasLayerbase() {
  return Boolean(process.env.DATABASE_URL) && process.env.DEMO_MODE === 'false'
}

describe('Layerbase persist writes only changed rows', () => {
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

  it('keeps untouched rows in place and finishes a one-field save quickly', async () => {
    if (!hasLayerbase()) {
      throw new Error(
        REQUIRE_LAYERBASE
          ? 'Layerbase close requires DATABASE_URL and DEMO_MODE=false; skipping is not allowed'
          : 'DATABASE_URL missing. Documented local skip: do not run this file without DB. Close evidence uses pnpm test:layerbase.',
      )
    }

    const sql = postgres(process.env.DATABASE_URL!, {
      max: 1,
      ssl: 'require',
      prepare: false,
      connect_timeout: 10,
    })
    try {
      clearStoreCache()
      process.env.DEMO_MODE = 'false'
      const store = await ensureStore()
      const supplier = await sql<{ xmin: string }[]>`select xmin::text as xmin from erp_suppliers order by id limit 1`
      expect(supplier[0]?.xmin).toBeTruthy()
      const beforeXmin = supplier[0]!.xmin

      const admin = store.roles.find((r) => r.id === 'admin')
      expect(admin).toBeTruthy()
      const previous = admin!.description
      admin!.description = `row-persist-${Date.now()}`

      const t0 = Date.now()
      await persistStore(store)
      const persistMs = Date.now() - t0

      const after = await sql<{ xmin: string }[]>`select xmin::text as xmin from erp_suppliers order by id limit 1`
      expect(after[0]?.xmin, 'untouched supplier row must not be rewritten').toBe(beforeXmin)
      expect(persistMs, `one-field persist took ${persistMs}ms`).toBeLessThan(8_000)

      admin!.description = previous
      await persistStore(store)
    } finally {
      clearStoreCache()
      await sql.end({ timeout: 2 })
    }
  }, 30_000)

  it('fails a hung Layerbase query well before the old 180s suite timeout', async () => {
    if (!hasLayerbase()) {
      throw new Error(
        REQUIRE_LAYERBASE
          ? 'Layerbase close requires DATABASE_URL and DEMO_MODE=false; skipping is not allowed'
          : 'DATABASE_URL missing. Documented local skip: do not run this file without DB. Close evidence uses pnpm test:layerbase.',
      )
    }

    const { getPg } = await import('../../server/utils/db')
    const sql = getPg()
    const t0 = Date.now()
    await expect(sql`select pg_sleep(30)`).rejects.toThrow()
    expect(Date.now() - t0).toBeLessThan(20_000)
  }, 25_000)
})
