import { describe, expect, it } from 'vitest'
import {
  PUBLIC_PRODUCT_DTO_KEYS,
  enquiryDtoSchema,
  publicProductDtoSchema,
} from '../src/index'

const ALLOWLIST = [
  'id',
  'sku',
  'name',
  'brand',
  'vintage',
  'origin',
  'bottleSizeMl',
  'abv',
  'marketingDescription',
  'tastingNotes',
  'foodPairing',
  'servingRecommendations',
  'seo',
  'photography',
  'publishedAt',
  'publishVersion',
] as const

const validProduct = {
  id: 'p-red',
  sku: 'SW-RED-750',
  name: 'Red Blend',
  brand: 'Summit Reserve Wine',
  vintage: '2026',
  origin: 'Tanzania',
  bottleSizeMl: 750,
  abv: 13.5,
  marketingDescription: 'A structured red blend.',
  tastingNotes: 'Dark fruit',
  foodPairing: 'Grilled meats',
  servingRecommendations: '16–18°C',
  seo: { title: 'Red Blend', description: 'Summit red blend' },
  photography: [{ url: 'https://media.example/r2/red.jpg', alt: 'Red Blend bottle' }],
  publishedAt: '2026-12-01T12:00:00+03:00',
  publishVersion: 3,
}

describe('public product DTO allowlist', () => {
  it('allowlist keys match API_DOCUMENTATION §3.1', () => {
    expect([...PUBLIC_PRODUCT_DTO_KEYS].sort()).toEqual([...ALLOWLIST].sort())
  })

  it('parses an allowlisted public product', () => {
    expect(publicProductDtoSchema.parse(validProduct).id).toBe('p-red')
  })

  it.each(['unitCost', 'stock', 'recipe', 'payroll', 'dayClose', 'physical', 'bom'])(
    'rejects forbidden key %s',
    (key) => {
      const result = publicProductDtoSchema.safeParse({ ...validProduct, [key]: 'secret' })
      expect(result.success).toBe(false)
    },
  )

  it('rejects an enquiry missing email', () => {
    const result = enquiryDtoSchema.safeParse({ name: 'Ada', message: 'Need a quote' })
    expect(result.success).toBe(false)
  })

  it('accepts a valid enquiry', () => {
    const parsed = enquiryDtoSchema.parse({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      message: 'Wholesale pricing for Red Blend',
    })
    expect(parsed.email).toBe('ada@example.com')
  })
})
