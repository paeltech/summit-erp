import { useStore } from '../../domain/store'
import { assertCan } from '../../domain/permissions'
import { requireUser } from '../../utils/session'
import {
  facilityInScope,
  matchesSearch,
  matchesStatus,
  inRange,
  parseDashboardFilters,
} from '../../domain/filters'
import { maintenanceDate } from '../../domain/dates'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'maintenance.write')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)

  if (!facilityInScope(store, filters.facilityId)) {
    return { filters, kpis: [], assets: [], workOrders: [] }
  }

  const assets = store.assets
    .filter((a) => matchesStatus(a.status, filters.status))
    .filter((a) => matchesSearch([a.name, a.location, a.id], filters.q))

  const workOrders = store.maintenanceWos
    .filter((w) => filters.priority === 'all' || w.priority === filters.priority)
    .filter((w) => matchesStatus(w.status, filters.status))
    .filter((w) => matchesSearch([w.title, w.assetId, w.id], filters.q))
    .filter((w) => {
      if (filters.department !== 'all' && filters.department !== 'Maintenance') return false
      return inRange(maintenanceDate(store, w.id), filters.range)
    })

  return {
    filters,
    kpis: [
      { label: 'Open work orders', value: workOrders.filter((w) => w.status !== 'Completed').length },
      { label: 'High priority', value: workOrders.filter((w) => w.priority === 'High').length },
      { label: 'Assets down', value: assets.filter((a) => a.status === 'In maintenance').length },
      { label: 'Available assets', value: assets.filter((a) => a.status === 'Available').length },
    ],
    assets,
    workOrders: workOrders.map((wo) => ({
      ...wo,
      asset: store.assets.find((a) => a.id === wo.assetId)?.name || wo.assetId,
      date: maintenanceDate(store, wo.id),
    })),
  }
})
