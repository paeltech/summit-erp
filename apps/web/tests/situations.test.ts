import { beforeEach, describe, expect, it } from 'vitest'
import { buildAssistInsights, buildSituations } from '../server/domain/situations'
import { buildPriorities } from '../server/domain/charts'
import { filterCommandEntries, buildCommandIndex } from '../app/utils/command-index'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('situations + assist', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('ranks critical QC / variance situations and exposes assist fields', () => {
    const store = useStore()
    const situations = buildSituations(store, {
      range: 'all',
      facilityId: 'fac-moshi',
      lens: 'all',
      family: 'all',
      supplierId: 'all',
      qcStatus: 'all',
      region: 'all',
      accountType: 'all',
      department: 'all',
      priority: 'all',
      q: '',
      status: 'all',
    })
    expect(situations.length).toBeGreaterThan(0)
    expect(situations.some((s) => s.severity === 'critical')).toBe(true)
    expect(situations.every((s) => s.suggestedAction && s.impact && s.href)).toBe(true)

    const insights = buildAssistInsights(store, situations)
    expect(insights[0]).toMatch(/critical|approval|hold|overdue|exception/i)
  })

  it('keeps buildPriorities compatible with situation payload', () => {
    const store = useStore()
    const rows = buildPriorities(store)
    expect(rows[0]).toMatchObject({
      area: expect.any(String),
      item: expect.any(String),
      status: expect.any(String),
      href: expect.any(String),
      suggestedAction: expect.any(String),
    })
  })
})

describe('command index', () => {
  it('indexes nav pages and filters actions', () => {
    const all = buildCommandIndex()
    expect(all.some((e) => e.path === '/make-and-trace/procurement')).toBe(true)
    expect(all.some((e) => e.kind === 'action')).toBe(true)

    const hits = filterCommandEntries(all, 'qc hold')
    expect(hits.some((h) => /quality/i.test(h.label) || h.path.includes('quality'))).toBe(true)
  })
})
