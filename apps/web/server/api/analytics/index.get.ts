import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { actionTrend, inboundVolumeSeries, pipelineByStage, qcStatusMix } from '../../domain/charts'
import { inRange, parseDashboardFilters } from '../../domain/filters'
import { finishedLotDate, incomingLotDate, maintenanceDate } from '../../domain/dates'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'analytics.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)

  const actions = store.actions.filter((a) => {
    if (filters.priority !== 'all') {
      // actions don't have priority — map via related maintenance WOs owner/department loosely
      return true
    }
    if (filters.department !== 'all') {
      const ownerDept = filters.department
      // owner is a free-text role label on actions; match loosely
      const map: Record<string, string[]> = {
        Warehouse: ['Warehouse', 'Receiving', 'Logistics'],
        Production: ['Production', 'Dispatch'],
        Quality: ['Quality'],
        Maintenance: ['Maintenance'],
        Logistics: ['Logistics', 'Dispatch'],
        Sales: ['Sales'],
        Finance: ['Finance'],
      }
      const aliases = map[ownerDept] || [ownerDept]
      if (!aliases.some((alias) => a.owner.includes(alias) || a.owner === alias)) return false
    }
    return inRange(a.dueAt, filters.range)
  })

  const maintenance = store.maintenanceWos.filter(
    (w) =>
      (filters.priority === 'all' || w.priority === filters.priority) &&
      inRange(maintenanceDate(store, w.id), filters.range),
  )

  return {
    filters,
    kpis: [
      { label: 'Metric definitions', value: store.metrics.length, href: '/run-and-improve/analytics' },
      {
        label: 'Open actions',
        value: actions.filter((a) => a.status === 'Open' || a.status === 'In progress').length,
        href: '/run-and-improve/analytics/actions',
      },
      {
        label: 'Open maint. WOs',
        value: maintenance.filter((w) => w.status !== 'Completed').length,
        href: '/run-and-improve/maintenance',
      },
      { label: 'Journal events', value: store.journal.filter((row) => inRange(row.at, filters.range)).length, href: '/admin/audit' },
    ],
    metrics: store.metrics,
    actions,
    trendChart: actionTrend({ ...store, actions }),
    inboundChart: inboundVolumeSeries(store, { range: filters.range }),
    pipelineChart: pipelineByStage({
      ...store,
      opportunities: store.opportunities.filter((o) => inRange(o.expectedClose, filters.range)),
    }),
    qcChart: qcStatusMix({
      ...store,
      incomingLots: store.incomingLots.filter((l) => inRange(incomingLotDate(store, l.id), filters.range)),
      finishedLots: store.finishedLots.filter((l) => inRange(finishedLotDate(store, l.id), filters.range)),
    }),
  }
})
