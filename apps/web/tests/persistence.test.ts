import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSeedStore, SEED_VERSION } from '../server/domain/seed'
import {
  clearStoreCache,
  ensureStore,
  persistStore,
  resetStore,
  useStore,
} from '../server/domain/store'
import { isDemoMode } from '../server/utils/db'

const hasDb = Boolean(process.env.DATABASE_URL) && process.env.DEMO_MODE === 'false'
const requireLayerbase = process.env.REQUIRE_LAYERBASE === 'true'

if (requireLayerbase && !hasDb) {
  describe('Layerbase durability', () => {
    it('fails the suite when Layerbase close is required and DATABASE_URL is absent', () => {
      throw new Error(
        'REQUIRE_LAYERBASE=true but DATABASE_URL is missing or DEMO_MODE is not false. Skipping Layerbase tests is not close evidence.',
      )
    })
  })
}

describe('ERP store persistence modes', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  afterEach(() => {
    clearStoreCache()
  })

  it('keeps in-memory seed when demo mode is on or DATABASE_URL missing', async () => {
    if (!isDemoMode()) {
      // Force demo path for this assertion when the suite runs against Layerbase.
      const prev = process.env.DEMO_MODE
      process.env.DEMO_MODE = 'true'
      clearStoreCache()
      const store = await ensureStore()
      expect(store.roles.length).toBeGreaterThan(0)
      expect(store.products[0]?.barcode || store.config.labeling.barcodeEnabled).toBeTruthy()
      process.env.DEMO_MODE = prev
      clearStoreCache()
      return
    }
    const store = await ensureStore()
    expect(store.roles.some((r) => r.id === 'admin')).toBe(true)
    expect(useStore()).toBe(store)
  })

  it('resetStore recreates fixtures at current SEED_VERSION', () => {
    const store = resetStore()
    expect(store.users).toHaveLength(createSeedStore().users.length)
    store.users.pop()
    const again = resetStore()
    expect(again.users).toHaveLength(createSeedStore().users.length)
    expect(SEED_VERSION).toMatch(/^2026-/)
  })
})

describe.runIf(requireLayerbase && hasDb)('Layerbase durability', () => {
  // Documented local skip: contributors without DATABASE_URL may run `pnpm test`.
  // Close evidence must use `pnpm test:layerbase` (REQUIRE_LAYERBASE=true) with 0 skipped.
  beforeEach(() => {
    process.env.DEMO_MODE = 'false'
    clearStoreCache()
  })

  afterEach(() => {
    clearStoreCache()
  })

  it('persists roles/config/labels across cache clear (process restart simulation)', async () => {
    const store = await ensureStore()
    const marker = `vitest-${Date.now()}`
    const roleCount = store.roles.length
    store.config.labeling.skuLabelTemplate = `SKU|{sku}|${marker}`
    const admin = store.roles.find((r) => r.id === 'admin')
    expect(admin).toBeTruthy()
    admin!.description = `Administrator ${marker}`
    expect(store.unitLabels.length).toBeGreaterThan(0)
    await persistStore(store)

    clearStoreCache()
    const reloaded = await ensureStore()
    expect(reloaded.roles.length).toBe(roleCount)
    expect(reloaded.config.labeling.skuLabelTemplate).toContain(marker)
    expect(reloaded.roles.find((r) => r.id === 'admin')?.description).toContain(marker)
    expect(reloaded.unitLabels.length).toBeGreaterThan(0)

    // restore templates for shared DB
    reloaded.config.labeling.skuLabelTemplate = createSeedStore().config.labeling.skuLabelTemplate
    const restoredAdmin = reloaded.roles.find((r) => r.id === 'admin')
    if (restoredAdmin) restoredAdmin.description = createSeedStore().roles.find((r) => r.id === 'admin')!.description
    await persistStore(reloaded)
  }, 60_000)
})
