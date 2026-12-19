/** Shared route → permission map (client middleware + server). Longest prefix wins. */
export const ROUTE_PERMISSIONS: { prefix: string; permission: string }[] = [
  { prefix: '/admin', permission: 'admin.*' },
  { prefix: '/cms', permission: 'cms.read' },
  { prefix: '/make-and-trace/procurement', permission: 'procurement.read' },
  { prefix: '/make-and-trace/quality', permission: 'quality.read' },
  { prefix: '/make-and-trace/inventory', permission: 'inventory.read' },
  { prefix: '/make-and-trace/production', permission: 'production.read' },
  { prefix: '/make-and-trace/traceability', permission: 'trace.read' },
  { prefix: '/sell-and-settle/crm', permission: 'crm.read' },
  { prefix: '/sell-and-settle/fulfillment', permission: 'fulfillment.write' },
  { prefix: '/sell-and-settle/finance', permission: 'crm.read' },
  { prefix: '/run-and-improve/maintenance', permission: 'maintenance.write' },
  { prefix: '/run-and-improve/workforce', permission: 'workforce.write' },
  { prefix: '/run-and-improve/hr', permission: 'hr.read' },
  { prefix: '/run-and-improve/analytics', permission: 'analytics.read' },
]

export function permissionForPath(path: string): string | null {
  const matches = ROUTE_PERMISSIONS.filter(
    (r) => path === r.prefix || path.startsWith(r.prefix + '/'),
  ).sort((a, b) => b.prefix.length - a.prefix.length)
  return matches[0]?.permission ?? null
}

export function canWithPermissions(permissions: string[], permission: string) {
  if (permissions.includes('admin.*')) return true
  return permissions.includes(permission)
}
