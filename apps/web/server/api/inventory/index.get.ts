import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { tankUtilization } from '../../domain/charts'
import {
  facilityInScope,
  matchesFamily,
  matchesQc,
  matchesSearch,
  matchesStatus,
  parseDashboardFilters,
} from '../../domain/filters'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'inventory.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const productName = (id: string) => store.products.find((p) => p.id === id)?.name || id

  if (!facilityInScope(store, filters.facilityId)) {
    return {
      filters,
      kpis: [],
      utilizationChart: [],
      tanks: [],
      stock: [],
      finishedLots: [],
      products: [],
      labeling: store.config.labeling,
    }
  }

  const incoming = store.incomingLots.filter(
    (l) =>
      matchesFamily(store, l.productId, filters.family) &&
      matchesQc(l.qcStatus, filters.qcStatus) &&
      matchesSearch([l.id, productName(l.productId)], filters.q),
  )
  const finished = store.finishedLots.filter(
    (l) =>
      matchesFamily(store, l.productId, filters.family) &&
      matchesQc(l.qcStatus, filters.qcStatus) &&
      matchesStatus(l.qcStatus, filters.status === 'all' ? 'all' : filters.status) &&
      matchesSearch([l.id, productName(l.productId)], filters.q),
  )
  const products = store.products
    .filter((p) => p.itemType === 'finished_good')
    .filter((p) => matchesFamily(store, p.id, filters.family))
    .filter((p) => matchesStatus(p.status, filters.status))
    .filter((p) => matchesSearch([p.sku, p.name, p.barcode, p.id], filters.q))

  const totalUsable = store.tanks.reduce((s, t) => s + t.usableL, 0)
  const totalContents = store.tanks.reduce((s, t) => s + t.contentsL, 0)
  const utilization = totalUsable ? Math.round((totalContents / totalUsable) * 100) : 0
  const finishedAvailable = finished.reduce((s, l) => s + l.quantities.available, 0)
  const scoped = { ...store, incomingLots: incoming, finishedLots: finished }

  return {
    filters,
    kpis: [
      { label: 'Tank utilization', value: utilization, suffix: '%', href: '/make-and-trace/inventory', delta: 'Metric · tank-utilization' },
      { label: 'Incoming lots', value: incoming.length, href: '/make-and-trace/inventory' },
      { label: 'Wine available (L)', value: incoming.reduce((s, l) => s + l.quantities.available, 0), suffix: ' L', href: '/make-and-trace/inventory' },
      { label: 'Finished available', value: finishedAvailable, suffix: ' btls', href: '/sell-and-settle/fulfillment' },
      {
        label: 'On QC hold',
        value:
          incoming.filter((l) => l.qcStatus === 'QC Hold').length +
          finished.filter((l) => l.qcStatus === 'QC Hold').length,
        href: '/make-and-trace/quality',
      },
    ],
    utilizationChart: tankUtilization(scoped),
    tanks: store.tanks.map((t) => ({
      ...t,
      utilization: t.usableL ? Math.round((t.contentsL / t.usableL) * 100) : 0,
      headroomL: t.usableL - t.contentsL,
    })),
    stock: incoming.map((l) => ({
      id: l.id,
      product: productName(l.productId),
      qcStatus: l.qcStatus,
      physical: l.quantities.physical,
      eligible: l.quantities.eligible,
      available: l.quantities.available,
      receiptId: l.receiptId,
    })),
    finishedLots: finished.map((l) => ({
      id: l.id,
      product: productName(l.productId),
      qcStatus: l.qcStatus,
      bottles: l.bottles,
      available: l.quantities.available,
      reserved: l.quantities.reserved,
      labelCount: store.unitLabels.filter((u) => u.lotId === l.id).length,
      href: `/make-and-trace/inventory/lots/${l.id}`,
    })),
    products: products.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      barcode: p.barcode || '',
      href: `/make-and-trace/inventory/products/${p.id}`,
    })),
    labeling: store.config.labeling,
  }
})
