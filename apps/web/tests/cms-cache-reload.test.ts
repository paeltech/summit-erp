import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const loadCmsFromDb = vi.fn()
const saveCmsToDb = vi.fn()

vi.mock('../server/db/cms-repository', () => ({
  loadCmsFromDb: (...args: unknown[]) => loadCmsFromDb(...args),
  saveCmsToDb: (...args: unknown[]) => saveCmsToDb(...args),
}))

const persisted = {
  content: {
    'p-red': {
      productId: 'p-red',
      marketingDescription: 'from-layerbase',
      tastingNotes: '',
      foodPairing: '',
      servingRecommendations: '',
      seoTitle: '',
      seoDescription: '',
      updatedBy: 'u-admin',
    },
  },
  media: [],
  publish: {
    'p-red': {
      productId: 'p-red',
      status: 'published',
      publishedAt: '2026-12-19T00:00:00.000Z',
      publishedBy: 'u-admin',
      publishVersion: 1,
      snapshotId: 'snap-p-red-1',
    },
  },
  snapshots: {
    'snap-p-red-1': {
      id: 'snap-p-red-1',
      productId: 'p-red',
      publishVersion: 1,
      payload: {
        productId: 'p-red',
        sku: 'SW-RED-750',
        marketingDescription: 'from-layerbase',
      },
      publishedAt: '2026-12-19T00:00:00.000Z',
      publishedBy: 'u-admin',
      status: 'published',
    },
  },
}

describe('CMS cache clear reloads Layerbase state', () => {
  const previousDemoMode = process.env.DEMO_MODE

  beforeEach(async () => {
    process.env.DEMO_MODE = 'false'
    loadCmsFromDb.mockReset()
    saveCmsToDb.mockReset()
    loadCmsFromDb.mockResolvedValue(structuredClone(persisted))
    saveCmsToDb.mockResolvedValue(undefined)
    const { resetStore } = await import('../server/domain/store')
    const { resetCmsState } = await import('../server/domain/cms')
    resetStore()
    resetCmsState()
  })

  afterEach(() => {
    process.env.DEMO_MODE = previousDemoMode
  })

  it('reloads CMS content and the published snapshot after cache clear', async () => {
    const { getCmsWorkbench, getPublishedSnapshot, resetCmsState } = await import('../server/domain/cms')

    const first = await getCmsWorkbench('p-red')
    expect(first.content.marketingDescription).toBe('from-layerbase')
    expect((await getPublishedSnapshot('p-red'))?.status).toBe('published')
    expect(loadCmsFromDb).toHaveBeenCalledTimes(1)

    resetCmsState()

    const reloaded = await getCmsWorkbench('p-red')
    expect(reloaded.content.marketingDescription).toBe('from-layerbase')
    expect((await getPublishedSnapshot('p-red'))?.payload.marketingDescription).toBe('from-layerbase')
    expect(loadCmsFromDb).toHaveBeenCalledTimes(2)
  })
})
