/** Display label for a stored unit of measure. Uses the item unit; does not guess from the name. */
export function measureLabel(uom?: string | null) {
  const key = String(uom || '')
    .trim()
    .toLowerCase()
  if (!key) return ''
  if (key === 'l' || key === 'lt' || key === 'ltr' || key === 'litre' || key === 'litres' || key === 'liter' || key === 'liters') {
    return 'litres'
  }
  if (key === 'ea' || key === 'each' || key === 'count' || key === 'pc' || key === 'pcs' || key === 'unit' || key === 'units') {
    return 'count'
  }
  if (key === 'kg' || key === 'kilogram' || key === 'kilograms') return 'kg'
  if (key === 'case' || key === 'cases' || key === 'cs') return 'cases'
  return String(uom).trim()
}

export function withMeasure<T extends { uom?: string | null }>(row: T) {
  return { ...row, measure: measureLabel(row.uom) }
}
