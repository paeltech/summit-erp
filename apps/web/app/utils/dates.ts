/** Shared admin date display: 12 Nov 2026. */
export function formatDate(value?: string | null) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00.000Z` : raw
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return raw
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export const DATE_COLUMN_KEYS = new Set([
  'date',
  'dueAt',
  'eta',
  'at',
  'createdAt',
  'postedAt',
  'openedAt',
  'expectedClose',
  'from',
  'to',
])
