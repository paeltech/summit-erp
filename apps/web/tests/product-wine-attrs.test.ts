import { describe, expect, it } from 'vitest'
import { isPublishEligible, productCreateSchema } from '../server/domain/product-schema'

const wineFinishedGood = {
  sku: 'SW-TEST-750',
  name: 'Test Red',
  family: 'wine',
  itemType: 'finished_good' as const,
  uom: 'btl',
  fillMl: 750,
  brand: 'Summit Reserve Wine',
  vintage: '2026',
  origin: 'Tanzania',
  abv: 13.5,
  status: 'draft',
}

describe('product wine attributes', () => {
  it('rejects wine finished goods missing brand, vintage, origin, or abv', () => {
    for (const key of ['brand', 'vintage', 'origin', 'abv'] as const) {
      const body = { ...wineFinishedGood }
      delete body[key]
      const result = productCreateSchema.safeParse(body)
      expect(result.success, `missing ${key} should fail`).toBe(false)
    }
  })

  it('rejects abv <= 0 or abv > 100', () => {
    expect(productCreateSchema.safeParse({ ...wineFinishedGood, abv: 0 }).success).toBe(false)
    expect(productCreateSchema.safeParse({ ...wineFinishedGood, abv: -1 }).success).toBe(false)
    expect(productCreateSchema.safeParse({ ...wineFinishedGood, abv: 100.1 }).success).toBe(false)
  })

  it('accepts a wine finished good with valid wine attrs', () => {
    const parsed = productCreateSchema.parse(wineFinishedGood)
    expect(parsed.brand).toBe('Summit Reserve Wine')
    expect(parsed.abv).toBe(13.5)
  })

  it('still creates non-wine products without wine attrs', () => {
    const juice = productCreateSchema.parse({
      sku: 'SJ-TEST-500',
      name: 'Test Juice',
      family: 'juice',
      itemType: 'finished_good',
      uom: 'btl',
      fillMl: 500,
    })
    expect(juice.family).toBe('juice')
    expect(juice.brand).toBeUndefined()

    const bottle = productCreateSchema.parse({
      sku: 'PKG-TEST',
      name: 'Test bottle',
      family: 'bottles',
      itemType: 'packaging',
      uom: 'ea',
    })
    expect(bottle.itemType).toBe('packaging')
  })

  it('treats only approved products as publish-eligible', () => {
    expect(isPublishEligible({ status: 'approved' })).toBe(true)
    expect(isPublishEligible({ status: 'draft' })).toBe(false)
    expect(isPublishEligible({ status: 'Active' })).toBe(false)
    expect(isPublishEligible({ status: 'Inactive' })).toBe(false)
  })
})
