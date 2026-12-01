import { describe, expect, it } from 'vitest'
import {
  matchesAccount,
  matchesSearch,
  matchesStatus,
  parseDashboardFilters,
} from '../server/domain/filters'

describe('parseDashboardFilters', () => {
  it('parses globals, journey sub-filters, and entity list q/status', () => {
    const f = parseDashboardFilters({
      range: '7d',
      facility: 'fac-moshi',
      family: 'wine',
      supplier: 'SUP-1',
      qc: 'QC Hold',
      region: 'Northern',
      accountType: 'Distributor',
      department: 'Quality',
      priority: 'High',
      q: 'Moshi',
      status: 'Active',
    })
    expect(f.range).toBe('7d')
    expect(f.facilityId).toBe('fac-moshi')
    expect(f.family).toBe('wine')
    expect(f.supplierId).toBe('SUP-1')
    expect(f.qcStatus).toBe('QC Hold')
    expect(f.region).toBe('Northern')
    expect(f.accountType).toBe('Distributor')
    expect(f.department).toBe('Quality')
    expect(f.priority).toBe('High')
    expect(f.q).toBe('moshi')
    expect(f.status).toBe('Active')
  })

  it('defaults missing entity status to all', () => {
    expect(parseDashboardFilters({}).status).toBe('all')
    expect(parseDashboardFilters({ status: 'all' }).status).toBe('all')
  })
})

describe('match helpers', () => {
  it('matchesAccount scopes region and type', () => {
    expect(matchesAccount({ region: 'Northern', type: 'Retail' }, { region: 'Northern', accountType: 'all' })).toBe(true)
    expect(matchesAccount({ region: 'Coastal', type: 'Retail' }, { region: 'Northern', accountType: 'all' })).toBe(false)
    expect(matchesAccount({ region: 'Northern', type: 'Retail' }, { region: 'all', accountType: 'Distributor' })).toBe(false)
  })

  it('matchesSearch and matchesStatus', () => {
    expect(matchesSearch(['ACC-1', 'Kilimanjaro Distributors'], 'kilima')).toBe(true)
    expect(matchesSearch(['ACC-1'], 'zzz')).toBe(false)
    expect(matchesStatus('Active', 'all')).toBe(true)
    expect(matchesStatus('Active', 'Active')).toBe(true)
    expect(matchesStatus('Inactive', 'Active')).toBe(false)
  })
})
