import { describe, expect, it } from 'vitest'
import { crumbsForPath } from '../app/utils/nav'

describe('crumbsForPath', () => {
  it('builds home crumb', () => {
    expect(crumbsForPath('/')).toEqual([{ label: 'Home', to: '/' }])
  })

  it('builds journey → section → child', () => {
    const crumbs = crumbsForPath('/sell-and-settle/crm/pipeline')
    expect(crumbs.map((c) => c.label)).toEqual(['Home', 'Sell & Settle', 'CRM', 'Pipeline'])
    expect(crumbs[2]?.to).toBe('/sell-and-settle/crm')
    expect(crumbs[3]?.to).toBe('/sell-and-settle/crm/pipeline')
  })

  it('appends entity detail under a list route', () => {
    const crumbs = crumbsForPath('/make-and-trace/procurement/purchase-orders/PO-2610-01')
    expect(crumbs.map((c) => c.label)).toEqual([
      'Home',
      'Make & Trace',
      'Procurement',
      'Purchase orders',
      'PO-2610-01',
    ])
  })

  it('handles inspection detail under quality', () => {
    const crumbs = crumbsForPath('/make-and-trace/quality/inspections/INS-014')
    expect(crumbs.map((c) => c.label)).toEqual([
      'Home',
      'Make & Trace',
      'Quality',
      'Inspections',
      'INS-014',
    ])
  })

  it('handles admin children', () => {
    const crumbs = crumbsForPath('/admin/roles')
    expect(crumbs.map((c) => c.label)).toEqual(['Home', 'Administration', 'Roles'])
  })

  it('builds crumbs for former shop-floor capture routes', () => {
    expect(crumbsForPath('/make-and-trace/production/execute').map((c) => c.label)).toEqual([
      'Home',
      'Make & Trace',
      'Production',
      'Execute',
    ])
    expect(crumbsForPath('/make-and-trace/procurement/trips').map((c) => c.label)).toEqual([
      'Home',
      'Make & Trace',
      'Procurement',
      'Inbound trips',
    ])
    expect(crumbsForPath('/sell-and-settle/fulfillment/pick').map((c) => c.label)).toEqual([
      'Home',
      'Sell & Settle',
      'Fulfillment',
      'Pick',
    ])
  })
})

