/** Shared chart scale / label helpers for decision-ready Summit charts. */

export const CHART_PALETTE = [
  '#b78c35', // brand gold
  '#632221', // noir / deep burgundy
  '#1f6b5a', // estate teal
  '#c45c26', // copper
  '#750c15', // wine red
] as const

export const QC_STATUS_COLORS: Record<string, string> = {
  Released: '#1f6b5a',
  'Partially Released': '#b78c35',
  'QC Hold': '#b63450',
  Rejected: '#750c15',
  Unknown: '#6c6255',
}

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
