import { describe, expect, it } from 'vitest'
import { measureLabel } from '../app/utils/measure'
import { resolveItemUom } from '../server/domain/measure'
import { createSeedStore } from '../server/domain/seed'

describe('measure labels', () => {
  it('maps stored units to litres, count, kg, or cases', () => {
    expect(measureLabel('L')).toBe('litres')
    expect(measureLabel('ea')).toBe('count')
    expect(measureLabel('kg')).toBe('kg')
    expect(measureLabel('case')).toBe('cases')
  })

  it('takes a missing purchase unit from the product master', () => {
    const store = createSeedStore()
    expect(resolveItemUom(store, 'm-bottle-750')).toBe('ea')
    expect(resolveItemUom(store, 'm-cork', 'ea')).toBe('ea')
    expect(resolveItemUom(store, 'm-sugar')).toBe('kg')
  })
})
