import { describe, expect, it } from 'vitest'
import { PUBLIC_PRODUCT_DTO_KEYS, publicProductDtoSchema } from '@summit/contracts'
import { serializePublishedSnapshot } from '../src/serialize'

const snapshot = {
  id: 'snap-p-red-1',
  productId: 'p-red',
  publishVersion: 3,
  publishedAt: '2026-12-19T00:00:00.000Z',
  status: 'published',
  payload: {
    productId: 'p-red',
    sku: 'SW-RED-750',
    name: 'Summit Reserve Wine – Red Blend',
    brand: 'Summit Reserve Wine',
    vintage: '2024',
    origin: 'Tanzania',
    fillMl: 750,
    abv: 13.5,
    marketingDescription: 'Estate red blend',
    tastingNotes: 'Black cherry',
    foodPairing: 'Grilled beef',
    servingRecommendations: 'Serve at 16C',
    seoTitle: 'Summit Red',
    seoDescription: 'Reserve red blend',
    media: [{ url: 'https://media.summit.local/a.jpg', alt: 'Bottle', sortOrder: 0 }],
    unitCost: 4200,
    recipe: 'secret blend',
    stock: { physical: 12 },
  },
}

describe('public DTO allowlist', () => {
  it('serializes snapshot fields onto the public allowlist only', () => {
    const dto = serializePublishedSnapshot(snapshot)
    expect(Object.keys(dto).sort()).toEqual([...PUBLIC_PRODUCT_DTO_KEYS].sort())
    expect(publicProductDtoSchema.parse(dto)).toMatchObject({
      id: 'p-red',
      sku: 'SW-RED-750',
      bottleSizeMl: 750,
      seo: { title: 'Summit Red', description: 'Reserve red blend' },
      photography: [{ url: 'https://media.summit.local/a.jpg', alt: 'Bottle' }],
      publishVersion: 3,
    })
    expect(JSON.stringify(dto)).not.toMatch(/unitCost|physical|recipe|bom|payroll|dayClose|accountId/)
  })
})
