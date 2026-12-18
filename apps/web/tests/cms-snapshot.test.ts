import { beforeEach, describe, expect, it } from 'vitest'
import {
  buildCmsSnapshotPayload,
  getPublishedSnapshot,
  previewCmsProduct,
  publishCmsProduct,
  resetCmsState,
  unpublishCmsProduct,
  updateCmsContent,
} from '../server/domain/cms'
import { resetStore, useStore } from '../server/domain/store'

const FORBIDDEN = /unitCost|recipe|stock|supplier|customer|payroll|dayClose|physical|bom/i

describe('CMS snapshot allowlist and publish lifecycle', () => {
  beforeEach(() => {
    resetStore()
    resetCmsState()
  })

  it('builds a snapshot from allowlisted ERP fields, CMS fields, and approved media', () => {
    const store = useStore()
    const product = store.products.find((p) => p.id === 'p-red')!
    updateCmsContent('p-red', {
      marketingDescription: 'Estate red blend',
      tastingNotes: 'Black cherry',
      foodPairing: 'Grilled beef',
      servingRecommendations: 'Serve at 16C',
      seoTitle: 'Summit Red',
      seoDescription: 'Reserve red blend',
    }, 'u-admin')

    const payload = buildCmsSnapshotPayload(product, {
      marketingDescription: 'Estate red blend',
      tastingNotes: 'Black cherry',
      foodPairing: 'Grilled beef',
      servingRecommendations: 'Serve at 16C',
      seoTitle: 'Summit Red',
      seoDescription: 'Reserve red blend',
    }, [
      { id: 'm1', productId: 'p-red', r2Key: 'cms/p-red/a.jpg', url: 'https://media.summit.local/a.jpg', alt: 'Bottle', sortOrder: 0, approved: true },
      { id: 'm2', productId: 'p-red', r2Key: 'cms/p-red/b.jpg', url: 'https://media.summit.local/b.jpg', alt: 'Draft', sortOrder: 1, approved: false },
    ])

    expect(payload).toMatchObject({
      sku: 'SW-RED-750',
      name: 'Summit Reserve Wine – Red Blend',
      brand: 'Summit Reserve Wine',
      vintage: '2024',
      origin: 'Tanzania',
      fillMl: 750,
      abv: 13.5,
      marketingDescription: 'Estate red blend',
      tastingNotes: 'Black cherry',
    })
    expect(payload.media).toEqual([
      { url: 'https://media.summit.local/a.jpg', alt: 'Bottle', sortOrder: 0 },
    ])
    expect(JSON.stringify(payload)).not.toMatch(FORBIDDEN)
    expect(payload).not.toHaveProperty('unitCost')
  })

  it('preview does not increment publish_version or write a snapshot', async () => {
    updateCmsContent('p-red', { marketingDescription: 'Preview copy' }, 'u-admin')
    const preview = await previewCmsProduct('p-red')
    expect(preview.payload.marketingDescription).toBe('Preview copy')
    expect(await getPublishedSnapshot('p-red')).toBeNull()
    expect(preview.publishVersion).toBe(0)
  })

  it('publish increments version and ERP edits stay off the snapshot until republish', async () => {
    const store = useStore()
    updateCmsContent('p-red', { marketingDescription: 'Live copy' }, 'u-admin')
    const first = await publishCmsProduct('p-red', store.users[0]!)
    expect(first.publishVersion).toBe(1)
    expect(first.status).toBe('published')
    expect((await getPublishedSnapshot('p-red'))?.payload.brand).toBe('Summit Reserve Wine')

    const product = store.products.find((p) => p.id === 'p-red')!
    product.brand = 'Changed After Publish'
    expect((await getPublishedSnapshot('p-red'))?.payload.brand).toBe('Summit Reserve Wine')

    const second = await publishCmsProduct('p-red', store.users[0]!)
    expect(second.publishVersion).toBe(2)
    expect((await getPublishedSnapshot('p-red'))?.payload.brand).toBe('Changed After Publish')
  })

  it('unpublish marks the snapshot unpublished without deleting the ERP product', async () => {
    const store = useStore()
    await publishCmsProduct('p-red', store.users[0]!)
    const unpublished = await unpublishCmsProduct('p-red', store.users[0]!)
    expect(unpublished.status).toBe('unpublished')
    expect((await getPublishedSnapshot('p-red'))?.status).toBe('unpublished')
    expect(store.products.some((p) => p.id === 'p-red')).toBe(true)
  })
})
