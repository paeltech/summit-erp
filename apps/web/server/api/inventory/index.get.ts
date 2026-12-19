import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { tankUtilization } from '../../domain/charts'
import {
  aggregateFinishedStock,
  aggregateMaterialStock,
  materialsConsumedForFinishedLot,
  summarizeMaterials,
} from '../../domain/inventory-lineage'
import {
  facilityInScope,
  matchesFamily,
  matchesQc,
  matchesSearch,
  inRange,
  matchesStatus,
  parseDashboardFilters,
} from '../../domain/filters'
import { finishedLotDate, incomingLotDate } from '../../domain/dates'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'inventory.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const productName = (id: string) => store.products.find((p) => p.id === id)?.name || id
  const productSku = (id: string) => store.products.find((p) => p.id === id)?.sku || id

  if (!facilityInScope(store, filters.facilityId)) {
    return {
      filters,
      kpis: [],
      utilizationChart: [],
      tanks: [],
      stock: [],
      materialStock: [],
      finishedStock: [],
      finishedLots: [],
      products: [],
      labeling: store.config.labeling,
    }
  }

  const incoming = store.incomingLots.filter(
    (l) =>
      matchesFamily(store, l.productId, filters.family) &&
      matchesQc(l.qcStatus, filters.qcStatus) &&
      matchesSearch([l.id, productName(l.productId), productSku(l.productId)], filters.q) &&
      inRange(incomingLotDate(store, l.id), filters.range),
  )
  const finished = store.finishedLots.filter(
    (l) =>
      matchesFamily(store, l.productId, filters.family) &&
      matchesQc(l.qcStatus, filters.qcStatus) &&
      matchesStatus(l.qcStatus, filters.status === 'all' ? 'all' : filters.status) &&
      matchesSearch([l.id, productName(l.productId), productSku(l.productId), l.workOrderId], filters.q) &&
      inRange(finishedLotDate(store, l.id), filters.range),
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
  const materialStock = aggregateMaterialStock(store, incoming)
  const finishedStock = aggregateFinishedStock(store, finished)
  const materialAvailable = materialStock.reduce((s, r) => s + r.available, 0)
  const scoped = { ...store, incomingLots: incoming, finishedLots: finished }

  return {
    filters,
    kpis: [
      { label: 'Tank utilization', value: utilization, suffix: '%', href: '/make-and-trace/inventory', delta: 'Metric · tank-utilization' },
      { label: 'FG SKUs on hand', value: finishedStock.length, href: '/make-and-trace/inventory' },
      { label: 'Finished available', value: finishedAvailable, suffix: ' btls', href: '/make-and-trace/inventory' },
      { label: 'Material lines', value: materialStock.length, href: '/make-and-trace/inventory', delta: `${Math.round(materialAvailable)} avail units` },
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
    stock: incoming.map((l) => {
      const product = store.products.find((p) => p.id === l.productId)
      return {
        id: l.id,
        product: productName(l.productId),
        sku: productSku(l.productId),
        itemType: product?.itemType || 'raw_material',
        qcStatus: l.qcStatus,
        physical: l.quantities.physical,
        eligible: l.quantities.eligible,
        available: l.quantities.available,
        uom: product?.uom || '',
        receiptId: l.receiptId,
        date: incomingLotDate(store, l.id),
      }
    }),
    materialStock,
    finishedStock,
    finishedLots: finished.map((l) => {
      const materials = materialsConsumedForFinishedLot(store, l)
      return {
        id: l.id,
        product: productName(l.productId),
        sku: productSku(l.productId),
        workOrderId: l.workOrderId,
        workOrderHref: `/make-and-trace/production/work-orders/${l.workOrderId}`,
        qcStatus: l.qcStatus,
        bottles: l.bottles,
        available: l.quantities.available,
        reserved: l.quantities.reserved,
        materialCount: materials.length,
        materialsSummary: summarizeMaterials(materials),
        materials,
        labelCount: store.unitLabels.filter((u) => u.lotId === l.id).length,
        href: `/make-and-trace/inventory/lots/${l.id}`,
        date: finishedLotDate(store, l.id),
      }
    }),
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
