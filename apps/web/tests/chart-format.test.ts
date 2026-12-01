import { describe, expect, it } from 'vitest'
import {
  formatChartAxisLabel,
  formatChartTick,
  funnelConversionPct,
  insightConcentration,
  insightHoldRate,
  insightTopCategory,
  niceCeil,
  QC_STATUS_COLORS,
  taperFunnelValues,
} from '../lib/chart-format'
import { crmFunnel, pipelineByStage, qcStatusMix } from '../server/domain/charts'
import { resetStore, useStore } from '../server/domain/store'

describe('chart formatters', () => {
  it('niceCeil avoids oversized empty headroom', () => {
    expect(niceCeil(26800)).toBeLessThanOrEqual(30000)
    expect(niceCeil(26800)).toBeGreaterThanOrEqual(26800)
    expect(niceCeil(85)).toBe(100)
    expect(niceCeil(9.2)).toBeGreaterThanOrEqual(10)
  })

  it('formats ticks for GM-readable scales', () => {
    expect(formatChartTick(26800)).toMatch(/k/)
    expect(formatChartTick(85)).toBe('85')
    expect(formatChartTick(12.7)).toBe('13')
  })

  it('formats human X-axis date labels', () => {
    expect(formatChartAxisLabel('2026-10-10')).toBe('Oct 10')
    expect(formatChartAxisLabel('2026-11-05', { range: '7d' })).toMatch(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/)
    expect(
      formatChartAxisLabel('2026-01-15', {
        allLabels: ['2026-01-15', '2026-03-01', '2026-06-01', '2026-09-01'],
      }),
    ).toBe('Jan')
    expect(formatChartAxisLabel('Qualify')).toBe('Qualify')
  })

  it('keeps funnel conversion ≤100% and tapers stage values', () => {
    expect(funnelConversionPct(14, 6)).toBe(100)
    expect(funnelConversionPct(6, 10)).toBe(60)
    expect(taperFunnelValues([10, 6, 14, 10, 2])).toEqual([10, 6, 6, 6, 2])
  })

  it('writes decision insights for categories and QC hold rate', () => {
    expect(insightTopCategory([
      { label: 'Proposal', value: 85 },
      { label: 'Qualify', value: 37 },
    ], 'M TZS')).toMatch(/Proposal.*ahead|leads/i)
    expect(insightConcentration([
      { label: 'A', value: 70 },
      { label: 'B', value: 20 },
      { label: 'C', value: 10 },
    ], 'M TZS')).toMatch(/Top two/)
    expect(insightHoldRate([
      { label: 'Released', value: 30 },
      { label: 'QC Hold', value: 4 },
      { label: 'Partially Released', value: 9 },
    ])).toMatch(/hold|partial/i)
  })
})

describe('decision-ready chart series', () => {
  it('uses full pipeline stage names and contrast QC colors', () => {
    resetStore()
    const store = useStore()
    const pipeline = pipelineByStage(store)
    expect(pipeline.map((p) => p.label)).toEqual(['Qualify', 'Proposal', 'Negotiation'])
    expect(pipeline.every((p) => p.value > 0 && Boolean(p.color))).toBe(true)

    const qc = qcStatusMix(store)
    expect(qc.some((p) => p.label === 'QC Hold' && p.color === QC_STATUS_COLORS['QC Hold'])).toBe(true)
    expect(qc.some((p) => p.label === 'Released' && p.color === QC_STATUS_COLORS.Released)).toBe(true)
  })

  it('builds a non-increasing CRM conversion funnel', () => {
    resetStore()
    const funnel = crmFunnel(useStore())
    expect(funnel[0]!.value).toBeGreaterThanOrEqual(8)
    for (let i = 1; i < funnel.length; i++) {
      expect(funnel[i]!.value).toBeLessThanOrEqual(funnel[i - 1]!.value)
      expect(funnelConversionPct(funnel[i]!.value, funnel[i - 1]!.value)).toBeLessThanOrEqual(100)
    }
  })
})
