import { describe, expect, it } from 'vitest'
import { projectErpProductToPublic } from '../src/index'

const erpProduct = {
  id: 'p-red',
  sku: 'SW-RED-750',
  name: 'Summit Reserve Wine – Red Blend',
  brand: 'Summit Reserve Wine',
  vintage: '2024',
  origin: 'Tanzania',
  fillMl: 750,
  abv: 13.5,
  unitCost: 4200,
  bom: [{ productId: 'm-bottle-750', qty: 1 }],
  stock: { physical: 1200, available: 800 },
  recipe: 'secret blend',
  status: 'approved',
}

describe('ERP to public product projection', () => {
  it('omits unitCost, BOM, stock, and recipe even when present on the ERP product', () => {
    const projected = projectErpProductToPublic(erpProduct)
    expect(projected).toMatchObject({
      id: 'p-red',
      sku: 'SW-RED-750',
      name: 'Summit Reserve Wine – Red Blend',
      brand: 'Summit Reserve Wine',
      vintage: '2024',
      origin: 'Tanzania',
      bottleSizeMl: 750,
      abv: 13.5,
    })
    expect(projected).not.toHaveProperty('unitCost')
    expect(projected).not.toHaveProperty('bom')
    expect(projected).not.toHaveProperty('stock')
    expect(projected).not.toHaveProperty('recipe')
    expect(JSON.stringify(projected)).not.toMatch(/unitCost|4200|secret blend/)
  })
})
