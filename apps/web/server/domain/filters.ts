import type { ErpStore } from './types'

export type WorkspaceRange = '7d' | '30d' | '90d' | 'all'
export type WorkspaceLens = 'all' | 'make' | 'sell' | 'run'
/** Product / procurement category id, or 'all'. Driven by tenant config. */
export type WorkspaceFamily = string
export type WorkspaceRegion = 'all' | 'Northern' | 'Coastal' | 'Islands' | 'Southern' | 'Lake'
export type WorkspaceAccountType = 'all' | 'Distributor' | 'Hospitality' | 'Retail' | 'On-premise'
export type WorkspaceDepartment = 'all' | 'Warehouse' | 'Production' | 'Quality' | 'Maintenance' | 'Logistics' | 'Sales' | 'Finance'
export type WorkspacePriority = 'all' | 'High' | 'Medium' | 'Low'
export type WorkspaceQcStatus = 'all' | 'QC Hold' | 'Released'

export type DashboardFilters = {
  range: WorkspaceRange
  facilityId: string
  lens: WorkspaceLens
  family: WorkspaceFamily
  supplierId: string
  qcStatus: WorkspaceQcStatus
  region: WorkspaceRegion
  accountType: WorkspaceAccountType
  department: WorkspaceDepartment
  priority: WorkspacePriority
  /** Entity-list search (name/sku/id). Empty = no text filter. */
  q: string
  /** Entity-list status. 'all' = no status filter. */
  status: string
}

const REF = new Date('2026-11-14T23:59:59.000Z').getTime()

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

export function parseDashboardFilters(query: Record<string, unknown>): DashboardFilters {
  const statusRaw = query.status
  const status =
    statusRaw == null || statusRaw === '' || statusRaw === 'all' ? 'all' : String(statusRaw)
  return {
    range: pick(query.range, ['7d', '30d', '90d', 'all'] as const, '30d'),
    facilityId: String(query.facility || 'fac-moshi'),
    lens: pick(query.lens ?? query.journey, ['all', 'make', 'sell', 'run'] as const, 'all'),
    family: String(query.family || 'all'),
    supplierId: String(query.supplier || 'all'),
    qcStatus: pick(query.qc, ['all', 'QC Hold', 'Released'] as const, 'all'),
    region: pick(query.region, ['all', 'Northern', 'Coastal', 'Islands', 'Southern', 'Lake'] as const, 'all'),
    accountType: pick(query.accountType, ['all', 'Distributor', 'Hospitality', 'Retail', 'On-premise'] as const, 'all'),
    department: pick(query.department, ['all', 'Warehouse', 'Production', 'Quality', 'Maintenance', 'Logistics', 'Sales', 'Finance'] as const, 'all'),
    priority: pick(query.priority, ['all', 'High', 'Medium', 'Low'] as const, 'all'),
    q: String(query.q || '').trim().toLowerCase(),
    status,
  }
}

export function rangeStartMs(range: WorkspaceRange): number | null {
  if (range === 'all') return null
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90
  return REF - days * 24 * 60 * 60 * 1000
}

export function inRange(iso: string | undefined, range: WorkspaceRange): boolean {
  if (range === 'all' || !iso) return true
  const start = rangeStartMs(range)
  if (start == null) return true
  return new Date(iso).getTime() >= start
}

export function productFamily(store: ErpStore, productId: string): string {
  return store.products.find((p) => p.id === productId)?.family || ''
}

export function matchesFamily(store: ErpStore, productId: string | undefined, family: WorkspaceFamily): boolean {
  if (family === 'all' || !productId) return true
  return productFamily(store, productId) === family
}

export function matchesSupplier(supplierId: string | undefined, filter: string): boolean {
  if (filter === 'all' || !supplierId) return filter === 'all'
  return supplierId === filter
}

export function matchesQc(status: string | undefined, filter: WorkspaceQcStatus): boolean {
  if (filter === 'all' || !status) return true
  return status === filter
}

export function matchesAccount(
  account: { region: string; type: string } | undefined,
  filters: Pick<DashboardFilters, 'region' | 'accountType'>,
): boolean {
  if (!account) return filters.region === 'all' && filters.accountType === 'all'
  if (filters.region !== 'all' && account.region !== filters.region) return false
  if (filters.accountType !== 'all' && account.type !== filters.accountType) return false
  return true
}

export function matchesStatus(value: string | undefined, filter: string): boolean {
  if (filter === 'all' || !filter) return true
  return (value || '') === filter
}

export function matchesSearch(haystacks: Array<string | undefined | null>, q: string): boolean {
  if (!q) return true
  return haystacks.some((h) => (h || '').toLowerCase().includes(q))
}

/**
 * Facility scope: seed is single-facility (Moshi). Unknown facility → empty;
 * known facility → in-scope (all current plant data belongs to that site).
 */
export function facilityInScope(store: ErpStore, facilityId: string): boolean {
  return store.facilities.some((f) => f.id === facilityId)
}

export function showMake(lens: WorkspaceLens) {
  return lens === 'all' || lens === 'make'
}

export function showSell(lens: WorkspaceLens) {
  return lens === 'all' || lens === 'sell'
}

export function showRun(lens: WorkspaceLens) {
  return lens === 'all' || lens === 'run'
}

/** @deprecated use showMake(lens) — kept for gradual rename */
export type WorkspaceJourney = WorkspaceLens
