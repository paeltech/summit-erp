/** Shared row filter/sort helpers for DomainDataTable (DB-backed row arrays). */

export function cellText(value: unknown): string {
  if (value == null) return ''
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export function compareValues(a: unknown, b: unknown): number {
  const aEmpty = a == null || a === ''
  const bEmpty = b == null || b === ''
  if (aEmpty && bEmpty) return 0
  if (aEmpty) return 1
  if (bEmpty) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  const aNum = typeof a === 'string' && a.trim() !== '' && !Number.isNaN(Number(a)) ? Number(a) : null
  const bNum = typeof b === 'string' && b.trim() !== '' && !Number.isNaN(Number(b)) ? Number(b) : null
  if (aNum != null && bNum != null) return aNum - bNum
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
}

export function filterRows<T extends Record<string, unknown>>(
  rows: T[],
  query: string,
  keys: string[],
): T[] {
  const q = query.trim().toLowerCase()
  if (!q) return rows
  return rows.filter((row) => keys.some((key) => cellText(row[key]).toLowerCase().includes(q)))
}

export function sortRows<T extends Record<string, unknown>>(
  rows: T[],
  key: string | null,
  dir: 'asc' | 'desc' = 'asc',
): T[] {
  if (!key) return rows
  const sign = dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => sign * compareValues(a[key], b[key]))
}
