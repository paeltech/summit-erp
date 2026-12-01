export type FilterScope = 'home' | 'make' | 'sell' | 'run'

export type WorkspaceRange = '7d' | '30d' | '90d' | 'all'
export type WorkspaceLens = 'all' | 'make' | 'sell' | 'run'
/** Category id from tenant config, or 'all'. */
export type WorkspaceFamily = string
export type WorkspaceRegion = 'all' | 'Northern' | 'Coastal' | 'Islands' | 'Southern' | 'Lake'
export type WorkspaceAccountType = 'all' | 'Distributor' | 'Hospitality' | 'Retail' | 'On-premise'
export type WorkspaceDepartment = 'all' | 'Warehouse' | 'Production' | 'Quality' | 'Maintenance' | 'Logistics' | 'Sales' | 'Finance'
export type WorkspacePriority = 'all' | 'High' | 'Medium' | 'Low'
export type WorkspaceQcStatus = 'all' | 'QC Hold' | 'Released'

/** Full filter bag — globals + journey sub-filters + entity list search/status. */
export type WorkspaceFilters = {
  range: WorkspaceRange
  facilityId: string
  // home
  lens: WorkspaceLens
  // make
  family: WorkspaceFamily
  supplierId: string
  qcStatus: WorkspaceQcStatus
  // sell
  region: WorkspaceRegion
  accountType: WorkspaceAccountType
  // run
  department: WorkspaceDepartment
  priority: WorkspacePriority
  // entity lists
  q: string
  status: string
}

const defaults: WorkspaceFilters = {
  range: '30d',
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
}

/** Keys that stay ERP-wide across every journey. */
export const GLOBAL_FILTER_KEYS = ['range', 'facilityId'] as const

/** Journey-specific keys (not global). */
export function scopeSubKeys(scope: FilterScope): (keyof WorkspaceFilters)[] {
  switch (scope) {
    case 'home':
      return ['lens']
    case 'make':
      return ['family', 'supplierId', 'qcStatus', 'q', 'status']
    case 'sell':
      return ['region', 'accountType', 'q', 'status']
    case 'run':
      return ['department', 'priority', 'q', 'status']
  }
}

/** Query keys relevant to each journey scope (plus universal range/facility). */
export function scopeQueryKeys(scope: FilterScope): (keyof WorkspaceFilters)[] {
  return [...GLOBAL_FILTER_KEYS, ...scopeSubKeys(scope)]
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

function applyKeyToQuery(
  query: Record<string, string | undefined>,
  key: keyof WorkspaceFilters,
  next: WorkspaceFilters,
) {
  if (key === 'range') query.range = next.range
  else if (key === 'facilityId') query.facility = next.facilityId
  else if (key === 'lens') query.lens = next.lens
  else if (key === 'family') query.family = next.family
  else if (key === 'supplierId') query.supplier = next.supplierId
  else if (key === 'qcStatus') query.qc = next.qcStatus
  else if (key === 'region') query.region = next.region
  else if (key === 'accountType') query.accountType = next.accountType
  else if (key === 'department') query.department = next.department
  else if (key === 'priority') query.priority = next.priority
  else if (key === 'q') {
    if (next.q) query.q = next.q
    else delete query.q
  } else if (key === 'status') {
    if (next.status && next.status !== 'all') query.status = next.status
    else delete query.status
  }
}

export function useWorkspaceFilters(scope: FilterScope = 'home') {
  const route = useRoute()
  const router = useRouter()

  const filters = computed<WorkspaceFilters>(() => ({
    range: pick(route.query.range, ['7d', '30d', '90d', 'all'] as const, defaults.range),
    facilityId: String(route.query.facility || defaults.facilityId),
    lens: pick(route.query.lens ?? route.query.journey, ['all', 'make', 'sell', 'run'] as const, defaults.lens),
    family: String(route.query.family || defaults.family),
    supplierId: String(route.query.supplier || defaults.supplierId),
    qcStatus: pick(route.query.qc, ['all', 'QC Hold', 'Released'] as const, defaults.qcStatus),
    region: pick(route.query.region, ['all', 'Northern', 'Coastal', 'Islands', 'Southern', 'Lake'] as const, defaults.region),
    accountType: pick(route.query.accountType, ['all', 'Distributor', 'Hospitality', 'Retail', 'On-premise'] as const, defaults.accountType),
    department: pick(route.query.department, ['all', 'Warehouse', 'Production', 'Quality', 'Maintenance', 'Logistics', 'Sales', 'Finance'] as const, defaults.department),
    priority: pick(route.query.priority, ['all', 'High', 'Medium', 'Low'] as const, defaults.priority),
    q: String(route.query.q || ''),
    status: String(route.query.status || 'all'),
  }))

  const queryParams = computed(() => {
    const f = filters.value
    const q: Record<string, string> = {
      range: f.range,
      facility: f.facilityId,
    }
    if (scope === 'home') q.lens = f.lens
    if (scope === 'make') {
      q.family = f.family
      q.supplier = f.supplierId
      q.qc = f.qcStatus
    }
    if (scope === 'sell') {
      q.region = f.region
      q.accountType = f.accountType
    }
    if (scope === 'run') {
      q.department = f.department
      q.priority = f.priority
    }
    if (f.q) q.q = f.q
    if (f.status && f.status !== 'all') q.status = f.status
    return q
  })

  async function setFilter<K extends keyof WorkspaceFilters>(key: K, value: WorkspaceFilters[K]) {
    const next = { ...filters.value, [key]: value }
    const query: Record<string, string | undefined> = { ...route.query } as Record<string, string | undefined>
    delete query.journey

    const isGlobal = (GLOBAL_FILTER_KEYS as readonly string[]).includes(key)
    if (isGlobal) {
      // Keep journey/entity params; only update globals.
      applyKeyToQuery(query, key, next)
    } else {
      // Refresh this scope's sub-keys; preserve globals and foreign journey keys for URL continuity.
      for (const k of scopeSubKeys(scope)) {
        applyKeyToQuery(query, k, next)
      }
      query.range = next.range
      query.facility = next.facilityId
    }
    await router.replace({ query })
  }

  async function resetFilters() {
    const query: Record<string, string | undefined> = { ...route.query } as Record<string, string | undefined>
    delete query.journey
    // Reset globals + this scope's sub-filters; leave other journey keys alone.
    query.range = defaults.range
    query.facility = defaults.facilityId
    const next = { ...defaults, range: defaults.range, facilityId: defaults.facilityId }
    for (const k of scopeSubKeys(scope)) {
      applyKeyToQuery(query, k, next)
    }
    await router.replace({ query })
  }

  /** Reset only journey/entity sub-filters; keep period + facility. */
  async function resetSubFilters() {
    const query: Record<string, string | undefined> = { ...route.query } as Record<string, string | undefined>
    delete query.journey
    const next = { ...filters.value, ...Object.fromEntries(scopeSubKeys(scope).map((k) => [k, defaults[k]])) } as WorkspaceFilters
    for (const k of scopeSubKeys(scope)) {
      applyKeyToQuery(query, k, next)
    }
    await router.replace({ query })
  }

  return { filters, queryParams, setFilter, resetFilters, resetSubFilters, defaults, scope }
}
