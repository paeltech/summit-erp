import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { qcStatusMix } from '../../domain/charts'
import {
  facilityInScope,
  matchesFamily,
  matchesQc,
  matchesSearch,
  matchesStatus,
  inRange,
  parseDashboardFilters,
} from '../../domain/filters'
import { finishedLotDate, incomingLotDate, inspectionDate } from '../../domain/dates'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'quality.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const productName = (id: string) => store.products.find((p) => p.id === id)?.name || id

  if (!facilityInScope(store, filters.facilityId)) {
    return {
      filters,
      kpis: [],
      statusChart: [],
      workbench: [],
      inspections: [],
      specs: [],
      capa: [],
    }
  }

  const incoming = store.incomingLots.filter(
    (l) =>
      matchesFamily(store, l.productId, filters.family) &&
      matchesQc(l.qcStatus, filters.qcStatus) &&
      matchesSearch([l.id, productName(l.productId)], filters.q) &&
      inRange(incomingLotDate(store, l.id), filters.range),
  )
  const finished = store.finishedLots.filter(
    (l) =>
      matchesFamily(store, l.productId, filters.family) &&
      matchesQc(l.qcStatus, filters.qcStatus) &&
      matchesSearch([l.id, productName(l.productId)], filters.q) &&
      inRange(finishedLotDate(store, l.id), filters.range),
  )
  const lotIds = new Set([...incoming.map((l) => l.id), ...finished.map((l) => l.id)])

  const inspections = store.inspections
    .filter((i) => lotIds.has(i.lotId) || filters.family === 'all')
    .filter((i) => matchesStatus(i.status, filters.status))
    .filter((i) => matchesSearch([i.id, i.lotId], filters.q))
    .filter((i) => inRange(inspectionDate(store, i.id), filters.range))

  const pending = inspections.filter((i) => i.status === 'Pending')
  const holdLots =
    incoming.filter((l) => l.qcStatus === 'QC Hold').length +
    finished.filter((l) => l.qcStatus === 'QC Hold').length

  const scopedStore = { ...store, incomingLots: incoming, finishedLots: finished, inspections }

  return {
    filters,
    kpis: [
      { label: 'Pending inspections', value: pending.length, href: '/make-and-trace/quality' },
      { label: 'Lots on hold', value: holdLots, href: '/make-and-trace/quality', delta: 'Metric · qc-hold-count' },
      { label: 'Completed inspections', value: inspections.filter((i) => i.status === 'Complete').length, href: '/make-and-trace/quality' },
      { label: 'Open CAPAs', value: store.actions.filter((a) => a.owner === 'Quality').length, href: '/make-and-trace/quality/capa' },
    ],
    statusChart: qcStatusMix(scopedStore),
    workbench: pending.map((ins) => {
      const lot = incoming.find((l) => l.id === ins.lotId) || finished.find((l) => l.id === ins.lotId)
      return {
        ...ins,
        product: lot ? productName(lot.productId) : '—',
        qcStatus: lot?.qcStatus || '—',
        physical: lot?.quantities.physical ?? 0,
        href: `/make-and-trace/quality/inspections/${ins.id}`,
        date: inspectionDate(store, ins.id),
      }
    }),
    inspections: inspections.map((ins) => {
      const lot =
        store.incomingLots.find((l) => l.id === ins.lotId) || store.finishedLots.find((l) => l.id === ins.lotId)
      return {
        ...ins,
        product: lot ? productName(lot.productId) : '—',
        date: inspectionDate(store, ins.id),
        href: `/make-and-trace/quality/inspections/${ins.id}`,
      }
    }),
    specs: store.products
      .filter((p) => matchesFamily(store, p.id, filters.family))
      .filter((p) => matchesStatus(p.status, filters.status))
      .filter((p) => matchesSearch([p.sku, p.name, p.id], filters.q))
      .map((p) => ({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        family: p.family,
        status: p.status,
      })),
    capa: store.actions.filter((a) => (a.metricId === 'qc-hold-count' || a.owner === 'Quality') && inRange(a.dueAt, filters.range)),
  }
})
