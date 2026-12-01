/** Shared chart scale / label helpers for decision-ready Summit charts. */

export const CHART_PALETTE = [
  '#8f6b28', // brand gold
  '#6b1e23', // wine red (brand)
  '#1f6b5a', // estate teal
  '#c45c26', // copper accent
  '#3d1819', // noir / deep burgundy
] as const

export const QC_STATUS_COLORS: Record<string, string> = {
  Released: '#1f6b5a',
  'Partially Released': '#8f6b28',
  'QC Hold': '#b63450',
  Rejected: '#6b1e23',
  Unknown: '#5b6570',
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

/** Nice ceiling with ~8% headroom — avoids 26.8k → 50k waste. */
export function niceCeil(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 1
  const padded = n * 1.08
  const mag = 10 ** Math.floor(Math.log10(padded))
  const norm = padded / mag
  const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
  const nice = steps.find((s) => norm <= s) ?? 10
  return nice * mag
}

export function chartTicks(maxValue: number, count = 3): number[] {
  const top = niceCeil(maxValue)
  if (count <= 2) return [top, 0]
  const mid = top / 2
  return [top, mid, 0]
}

export function formatChartTick(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `${Math.round(value / 100_000) / 10}M`
  if (abs >= 1000) return `${Math.round(value / 100) / 10}k`
  if (Number.isInteger(value)) return String(value)
  if (abs >= 10) return value.toFixed(0)
  return value.toFixed(1)
}

export function paletteColor(index: number): string {
  return CHART_PALETTE[index % CHART_PALETTE.length]!
}

/** Parse chart category strings: ISO date, MM-DD, or passthrough labels. */
export function parseChartDate(raw: string): Date | null {
  const s = (raw || '').trim()
  if (!s) return null
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const d = new Date(`${s.slice(0, 10)}T12:00:00`)
    return Number.isNaN(d.getTime()) ? null : d
  }
  if (/^\d{2}-\d{2}$/.test(s)) {
    const year = new Date().getFullYear()
    const d = new Date(`${year}-${s}T12:00:00`)
    return Number.isNaN(d.getTime()) ? null : d
  }
  return null
}

/**
 * Human X-axis labels: `Oct 10`, `Mon`/`Tue` (7d), or `Jan` (wide month span).
 * Non-dates (Qualify, Open, …) pass through unchanged.
 */
export function formatChartAxisLabel(
  raw: string,
  opts?: { range?: string; allLabels?: string[] },
): string {
  const d = parseChartDate(raw)
  if (!d) return raw

  const siblings = (opts?.allLabels || [])
    .map(parseChartDate)
    .filter((x): x is Date => Boolean(x))
  const rangeHint = (opts?.range || '').toLowerCase()

  if (rangeHint === '7d' || (siblings.length >= 2 && spanDays(siblings) <= 10)) {
    return WEEKDAYS[d.getDay()]!
  }
  if (
    rangeHint === '90d' ||
    rangeHint === 'all' ||
    (siblings.length >= 2 && spanDays(siblings) >= 60 && distinctMonths(siblings) >= 3)
  ) {
    return MONTHS[d.getMonth()]!
  }
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`
}

function spanDays(dates: Date[]): number {
  const times = dates.map((d) => d.getTime())
  return (Math.max(...times) - Math.min(...times)) / 86_400_000
}

function distinctMonths(dates: Date[]): number {
  return new Set(dates.map((d) => `${d.getFullYear()}-${d.getMonth()}`)).size
}

/** Prior-stage conversion; never reports nonsense >100% for a funnel. */
export function funnelConversionPct(current: number, previous: number | undefined): number {
  if (previous == null) return 100
  if (previous <= 0) return current > 0 ? 0 : 100
  return Math.min(100, Math.round((current / previous) * 100))
}

/** Enforce non-increasing funnel stage values for conversion visuals. */
export function taperFunnelValues(values: number[]): number[] {
  let cap = Number.POSITIVE_INFINITY
  return values.map((v) => {
    const next = Math.max(0, Math.min(v, cap))
    cap = next
    return next
  })
}

export function insightTopCategory(
  points: { label: string; value: number }[],
  unit = '',
): string {
  const ranked = [...points].filter((p) => p.value > 0).sort((a, b) => b.value - a.value)
  if (!ranked.length) return 'No values in range.'
  const top = ranked[0]!
  const total = ranked.reduce((s, p) => s + p.value, 0)
  const pct = total > 0 ? Math.round((top.value / total) * 100) : 0
  const second = ranked[1]
  if (second && total > 0) {
    const gap = Math.round(((top.value - second.value) / total) * 100)
    return `${top.label} leads at ${formatChartTick(top.value)}${unit ? ` ${unit}` : ''} (${pct}%) — ${gap}pp ahead of ${second.label}. Decide whether to rebalance.`
  }
  return `${top.label} leads at ${formatChartTick(top.value)}${unit ? ` ${unit}` : ''} (${pct}%).`
}

/** Concentration / long-tail hint for executive bar charts. */
export function insightConcentration(
  points: { label: string; value: number }[],
  unit = '',
): string {
  const ranked = [...points].filter((p) => p.value > 0).sort((a, b) => b.value - a.value)
  if (ranked.length < 2) return insightTopCategory(ranked, unit)
  const total = ranked.reduce((s, p) => s + p.value, 0)
  const top2 = ranked.slice(0, 2).reduce((s, p) => s + p.value, 0)
  const share = total > 0 ? Math.round((top2 / total) * 100) : 0
  return `Top two buckets hold ${share}% of ${formatChartTick(total)}${unit ? ` ${unit}` : ''} — treat the lead as the decision lever.`
}

export function insightHoldRate(points: { label: string; value: number }[]): string {
  const total = points.reduce((s, p) => s + p.value, 0)
  if (!total) return 'No lots in scope.'
  const hold = points.find((p) => /hold/i.test(p.label))?.value ?? 0
  const partial = points.find((p) => /partial/i.test(p.label))?.value ?? 0
  const holdPct = Math.round(((hold + partial) / total) * 100)
  if (holdPct === 0) return 'All lots released — no QC holds.'
  return `${holdPct}% of lots still on hold or partial release (${hold} hold · ${partial} partial).`
}

export function insightGroupedLead(
  series: { id: string; label: string; values: number[] }[],
  unit = '',
): string {
  const totals = series.map((s) => ({
    label: s.label,
    value: s.values.reduce((a, b) => a + b, 0),
  }))
  return insightTopCategory(totals, unit)
}
