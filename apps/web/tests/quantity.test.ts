import { describe, expect, it } from 'vitest'
import { applyScopedRelease, litresToBottles, recomputeAvailable, reserve, scaleVariable } from '../server/domain/quantity'

describe('quantity axes', () => {
  it('computes available as eligible minus reserved', () => {
    const q = recomputeAvailable({
      physical: 3960,
      eligible: 3924,
      reserved: 200,
      available: 0,
      rejected: 36,
      inTransit: 0,
    })
    expect(q.available).toBe(3724)
  })

  it('blocks release beyond physical scope', () => {
    expect(() =>
      applyScopedRelease(
        { physical: 995, eligible: 0, reserved: 0, available: 0, rejected: 0, inTransit: 0 },
        1000,
      ),
    ).toThrow(/cannot exceed/)
  })

  it('blocks over-reservation', () => {
    const released = applyScopedRelease(
      { physical: 100, eligible: 0, reserved: 0, available: 0, rejected: 0, inTransit: 0 },
      80,
    )
    expect(() => reserve(released, 90)).toThrow(/Insufficient/)
  })

  it('converts litres to 750ml bottles for UAT fixture', () => {
    expect(litresToBottles(2970, 750)).toBe(3960)
  })

  it('scales variable materials without halving fixed activities (caller keeps fixed separate)', () => {
    expect(scaleVariable(1.3333, 1500)).toBe(1999.95)
  })
})
