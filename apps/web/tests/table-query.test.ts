import { describe, expect, it } from 'vitest'
import { filterRows, sortRows } from '../lib/table-query'

const rows = [
  { id: 'B', name: 'Zebra', amount: 10 },
  { id: 'A', name: 'Apple', amount: 30 },
  { id: 'C', name: 'Mango', amount: 20 },
]

describe('table-query', () => {
  it('filters across searchable keys', () => {
    expect(filterRows(rows, 'app', ['id', 'name']).map((r) => r.id)).toEqual(['A'])
    expect(filterRows(rows, '30', ['amount']).map((r) => r.id)).toEqual(['A'])
  })

  it('sorts ascending and descending', () => {
    expect(sortRows(rows, 'name', 'asc').map((r) => r.name)).toEqual(['Apple', 'Mango', 'Zebra'])
    expect(sortRows(rows, 'amount', 'desc').map((r) => r.amount)).toEqual([30, 20, 10])
  })
})
