import type { QuantityAxes } from './types'

export function emptyQuantities(physical = 0): QuantityAxes {
  return {
    physical,
    eligible: 0,
    reserved: 0,
    available: 0,
    rejected: 0,
    inTransit: 0,
  }
}

/** Available = eligible released − active reservations (CORE-004). */
export function recomputeAvailable(q: QuantityAxes): QuantityAxes {
  return {
    ...q,
    available: Math.max(0, q.eligible - q.reserved),
  }
}

export function applyScopedRelease(q: QuantityAxes, qty: number): QuantityAxes {
  if (qty <= 0) throw new Error('Release quantity must be positive')
  if (qty > q.physical - q.rejected) {
    throw new Error('Approved amount cannot exceed eligible scope')
  }
  const next = {
    ...q,
    eligible: q.eligible + qty,
  }
  return recomputeAvailable(next)
}

export function reserve(q: QuantityAxes, qty: number): QuantityAxes {
  if (qty > q.available) throw new Error('Insufficient available quantity')
  return recomputeAvailable({ ...q, reserved: q.reserved + qty })
}

export function litresToBottles(litres: number, fillMl: number) {
  return Math.floor((litres * 1000) / fillMl)
}

export function scaleVariable(perLitre: number, targetLitres: number) {
  return Number((perLitre * targetLitres).toFixed(4))
}
