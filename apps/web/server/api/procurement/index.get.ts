import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import {
  inboundByCategoryOverTime,
  inboundVolumeSeries,
  procurementByCategory,
  procurementSpendByCategoryOverTime,
} from '../../domain/charts'
import { buildSituations } from '../../domain/situations'
import {
  facilityInScope,
  inRange,
  matchesFamily,
  matchesQc,
  matchesSearch,
  matchesStatus,
  matchesSupplier,
  parseDashboardFilters,
} from '../../domain/filters'
import { activeOptions } from '../../domain/config'
import { purchaseOrderDate, receiptDate, requisitionDate, tripDate } from '../../domain/dates'
import { productIdForTrip, resolveItemUom } from '../../domain/measure'
import { supplierStoredDate, supplierSupplies } from '../../domain/supplies'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'procurement.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const productName = (id: string) => store.products.find((p) => p.id === id)?.name || id
  const supplierName = (id: string) => store.suppliers.find((s) => s.id === id)?.name || id
  const qty = (n: number | undefined, fallback = 0) => n ?? fallback

  if (!facilityInScope(store, filters.facilityId)) {
    return {
      filters,
      categories: activeOptions(store.config.procurementCategories),
      kpis: [],
      inboundChart: [],
      spendByCategoryOverTime: [],
      inboundByCategoryOverTime: [],
      categoryChart: [],
      priorities: [],
      requisitions: [],
      purchaseOrders: [],
      trips: [],
      receipts: [],
      suppliers: [],
    }
  }

  const receiptsInScope = store.receipts.filter((r) => {
    if (!inRange(receiptDate(store, r), filters.range)) return false
    const trip = store.trips.find((t) => t.id === r.tripId)
    if (!matchesSupplier(trip?.supplierId, filters.supplierId)) return false
    const po = trip ? store.purchaseOrders.find((p) => p.id === trip.purchaseOrderId) : undefined
    const lot = store.incomingLots.find((l) => l.id === r.incomingLotId)
    const productId = lot?.productId || po?.productId
    if (!matchesFamily(store, productId, filters.family)) return false
    if (!matchesQc(lot?.qcStatus, filters.qcStatus)) return false
    return true
  })

  const tripsInScope = store.trips.filter((t) => {
    if (!matchesSupplier(t.supplierId, filters.supplierId)) return false
    if (!inRange(tripDate(store, t), filters.range)) return false
    const po = store.purchaseOrders.find((p) => p.id === t.purchaseOrderId)
    return matchesFamily(store, po?.productId, filters.family)
  })

  const purchaseOrdersInScope = store.purchaseOrders.filter((p) => inRange(purchaseOrderDate(store, p), filters.range))
  const requisitionsInScope = store.requisitions.filter((r) => inRange(requisitionDate(store, r), filters.range))

  const openMaterialPos = purchaseOrdersInScope.filter((p) => {
    if (p.status === 'Closed') return false
    const product = store.products.find((x) => x.id === p.productId)
    return product?.itemType !== 'finished_good'
  })

  return {
    filters,
    categories: activeOptions(store.config.procurementCategories),
    kpis: [
      {
        label: 'Open POs',
        value: purchaseOrdersInScope.filter(
          (p) =>
            p.status !== 'Closed' &&
            matchesFamily(store, p.productId, filters.family) &&
            matchesSupplier(p.supplierId, filters.supplierId),
        ).length,
        href: '/make-and-trace/procurement/purchase-orders',
      },
      {
        label: 'Packaging / materials POs',
        value: openMaterialPos.filter(
          (p) => matchesFamily(store, p.productId, filters.family) && matchesSupplier(p.supplierId, filters.supplierId),
        ).length,
        href: '/make-and-trace/procurement/purchase-orders',
      },
      {
        label: 'Active trips',
        value: tripsInScope.filter((t) => t.status !== 'Received').length,
        href: '/make-and-trace/procurement/trips',
      },
      { label: 'Receipts posted', value: receiptsInScope.length, href: '/make-and-trace/procurement/receipts' },
      {
        label: 'Variance (abs)',
        value: receiptsInScope.reduce((s, r) => s + Math.abs(qty(r.varianceQty, r.varianceLitres)), 0),
        href: '/make-and-trace/procurement/receipts',
      },
    ],
    inboundChart: inboundVolumeSeries(store, {
      range: filters.range,
      family: filters.family,
      supplierId: filters.supplierId,
    }),
    spendByCategoryOverTime: procurementSpendByCategoryOverTime(store, {
      range: filters.range,
      categories:
        filters.family === 'all'
          ? ['wine', 'bottles', 'closures', 'labels', 'cartons', 'ingredients']
          : [filters.family],
    }),
    inboundByCategoryOverTime: inboundByCategoryOverTime(store, {
      range: filters.range,
      categories:
        filters.family === 'all'
          ? ['wine', 'bottles', 'closures', 'labels', 'cartons']
          : [filters.family],
    }),
    categoryChart: procurementByCategory(store).filter((p) =>
      filters.family === 'all'
        ? true
        : store.config.procurementCategories.find((c) => c.label.startsWith(p.label.slice(0, 5)) || c.id === filters.family),
    ),
    priorities: buildSituations(store, { ...filters, lens: 'make' }).filter(
      (s) => s.area === 'Receiving' || s.area === 'Approvals',
    ),
    requisitions: requisitionsInScope
      .filter(
        (r) =>
          matchesFamily(store, r.productId, filters.family) &&
          matchesSupplier(r.supplierId, filters.supplierId),
      )
      .map((r) => {
        const product = store.products.find((p) => p.id === r.productId)
        return {
          ...r,
          plannedQty: r.plannedQty ?? r.plannedLitres ?? 0,
          plannedLitres: r.plannedQty ?? r.plannedLitres ?? 0,
          uom: resolveItemUom(store, r.productId, r.uom),
          date: requisitionDate(store, r),
          category: product?.family || '',
          itemType: product?.itemType || 'finished_good',
          supplier: supplierName(r.supplierId),
          product: productName(r.productId),
        }
      }),
    purchaseOrders: purchaseOrdersInScope
      .filter(
        (p) =>
          matchesFamily(store, p.productId, filters.family) &&
          matchesSupplier(p.supplierId, filters.supplierId) &&
          matchesStatus(p.status, filters.status) &&
          matchesSearch([p.id, p.status, supplierName(p.supplierId), productName(p.productId)], filters.q),
      )
      .map((p) => {
        const product = store.products.find((x) => x.id === p.productId)
        const lines = (p.lines?.length
          ? p.lines
          : [{ productId: p.productId, plannedQty: p.plannedQty ?? p.plannedLitres ?? 0, uom: p.uom, unitCost: p.unitCost }]
        ).map((line) => {
          const lineProduct = store.products.find((x) => x.id === line.productId)
          return {
            ...line,
            uom: resolveItemUom(store, line.productId, line.uom),
            product: productName(line.productId),
            category: lineProduct?.family || '',
            itemType: lineProduct?.itemType || 'finished_good',
          }
        })
        return {
          ...p,
          plannedQty: p.plannedQty ?? p.plannedLitres ?? 0,
          plannedLitres: p.plannedQty ?? p.plannedLitres ?? 0,
          uom: resolveItemUom(store, p.productId, p.uom),
          date: purchaseOrderDate(store, p),
          category: product?.family || '',
          itemType: product?.itemType || 'finished_good',
          lineCount: lines.length,
          lines,
          supplier: supplierName(p.supplierId),
          product: productName(p.productId),
        }
      }),
    trips: tripsInScope.map((t) => {
      const po = store.purchaseOrders.find((p) => p.id === t.purchaseOrderId)
      return {
        ...t,
        plannedQty: t.plannedQty ?? t.plannedLitres ?? 0,
        plannedLitres: t.plannedQty ?? t.plannedLitres ?? 0,
        uom: resolveItemUom(store, po?.productId, t.uom || po?.uom),
        date: tripDate(store, t),
        supplier: supplierName(t.supplierId),
      }
    }),
    receipts: receiptsInScope.map((r) => {
      const trip = store.trips.find((t) => t.id === r.tripId)
      const po = trip ? store.purchaseOrders.find((p) => p.id === trip.purchaseOrderId) : undefined
      return {
        ...r,
        measuredQty: qty(r.measuredQty, r.measuredLitres),
        varianceQty: qty(r.varianceQty, r.varianceLitres),
        measuredLitres: qty(r.measuredQty, r.measuredLitres),
        varianceLitres: qty(r.varianceQty, r.varianceLitres),
        uom: resolveItemUom(store, productIdForTrip(store, r.tripId) || po?.productId, r.uom || trip?.uom || po?.uom),
        date: receiptDate(store, r),
        postedAt: receiptDate(store, r),
      }
    }),
    suppliers: store.suppliers.map((supplier) => {
      const supplies = supplierSupplies(store, supplier.id)
      const date = supplierStoredDate(supplier as unknown as Record<string, unknown>)
      return {
        ...supplier,
        ...supplies,
        ...(date ? { date } : {}),
      }
    }),
    products: store.products,
  }
})
