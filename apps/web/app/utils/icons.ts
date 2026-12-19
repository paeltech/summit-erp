/**
 * Consistent Lucide icon names for Summit shell, KPIs, charts, and decisions.
 */
export type SummitIconName =
  | 'home'
  | 'procurement'
  | 'quality'
  | 'inventory'
  | 'production'
  | 'trace'
  | 'crm'
  | 'fulfillment'
  | 'finance'
  | 'maintenance'
  | 'workforce'
  | 'analytics'
  | 'admin'
  | 'cms'
  | 'alert'
  | 'check'
  | 'trending'
  | 'search'
  | 'inbox'
  | 'approvals'
  | 'collections'
  | 'receiving'
  | 'chart'

export function iconForPath(path: string): SummitIconName {
  if (path === '/' || path === '') return 'home'
  if (path.startsWith('/make-and-trace/procurement')) return 'procurement'
  if (path.startsWith('/make-and-trace/quality')) return 'quality'
  if (path.startsWith('/make-and-trace/inventory')) return 'inventory'
  if (path.startsWith('/make-and-trace/production')) return 'production'
  if (path.startsWith('/make-and-trace/traceability')) return 'trace'
  if (path.startsWith('/sell-and-settle/crm')) return 'crm'
  if (path.startsWith('/sell-and-settle/fulfillment')) return 'fulfillment'
  if (path.startsWith('/sell-and-settle/finance')) return 'finance'
  if (path.startsWith('/run-and-improve/maintenance')) return 'maintenance'
  if (path.startsWith('/run-and-improve/workforce')) return 'workforce'
  if (path.startsWith('/run-and-improve/hr')) return 'workforce'
  if (path.startsWith('/day-close')) return 'check'
  if (path.startsWith('/run-and-improve/analytics')) return 'analytics'
  if (path.startsWith('/admin')) return 'admin'
  if (path.startsWith('/cms')) return 'cms'
  return 'chart'
}

export function iconForArea(area?: string): SummitIconName {
  const a = (area || '').toLowerCase()
  if (a.includes('receiv')) return 'receiving'
  if (a.includes('approv')) return 'approvals'
  if (a.includes('quality') || a.includes('qc')) return 'quality'
  if (a.includes('crm') || a.includes('sales')) return 'crm'
  if (a.includes('collect') || a.includes('finance') || a.includes('ar')) return 'collections'
  if (a.includes('maint')) return 'maintenance'
  if (a.includes('work') || a.includes('attend')) return 'workforce'
  if (a.includes('product')) return 'production'
  return 'alert'
}

export function iconForKpi(label: string): SummitIconName {
  const l = label.toLowerCase()
  if (l.includes('qc') || l.includes('hold')) return 'quality'
  if (l.includes('variance') || l.includes('receiv')) return 'receiving'
  if (l.includes('pipeline') || l.includes('crm')) return 'crm'
  if (l.includes('ar') || l.includes('outstanding') || l.includes('invoice')) return 'finance'
  if (l.includes('stock') || l.includes('saleable') || l.includes('cases')) return 'inventory'
  if (l.includes('action') || l.includes('open')) return 'analytics'
  return 'trending'
}
