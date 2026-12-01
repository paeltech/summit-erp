import { describe, expect, it } from 'vitest'
import {
  formatChartTick,
  insightConcentration,
  insightHoldRate,
  insightTopCategory,
  niceCeil,
  QC_STATUS_COLORS,
} from '../lib/chart-format'
import { pipelineByStage, qcStatusMix } from '../server/domain/charts'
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
})
