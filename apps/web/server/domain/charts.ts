import { QC_STATUS_COLORS, paletteColor } from '../../lib/chart-format'
import type { ErpStore, GoodsReceipt } from './types'
import {
  inRange,
  matchesFamily,
  type DashboardFilters,
  type WorkspaceFamily,
  type WorkspaceRange,
} from './filters'

export type ChartPoint = { label: string; value: number; color?: string }

/** One named series for grouped / multi-line date charts. */
export type ChartSeries = {
  id: string
  label: string
  color?: string
  points: ChartPoint[]
}

export type GroupedChartDataset = {
  /** Shared X categories (usually dates). */
  categories: string[]
  series: { id: string; label: string; color: string; values: number[] }[]
}

function xVariance(r: GoodsReceipt) {
  return r.varianceQty ?? r.varianceLitres ?? 0
}

function shortDate(iso: string) {
  return iso.slice(5, 10)
}

/** Prefer days with the most active categories (then volume), keep chronological order. */
function densestDays(byDayCat: Map<string, Map<string, number>>, limit: number): string[] {
  return [...byDayCat.entries()]
    .map(([day, row]) => ({
      day,
      activity: [...row.values()].filter((v) => v > 0).length,
      volume: [...row.values()].reduce((s, v) => s + v, 0),
    }))
    .sort((a, b) => b.activity - a.activity || b.volume - a.volume || b.day.localeCompare(a.day))
    .slice(0, limit)
    .map((r) => r.day)
    .sort((a, b) => a.localeCompare(b))
}

function categoryLabel(store: ErpStore, catId: string) {
  return store.config.procurementCategories.find((c) => c.id === catId)?.label || catId
}

function productCost(store: ErpStore, productId: string, qty: number, unitCost?: number) {
  const product = store.products.find((p) => p.id === productId)
  const rate = unitCost ?? product?.unitCost ?? 0
  return qty * rate
}

/** Open PO planned qty by procurement category (bottles, corks, bulk wine, …). */
export function procurementByCategory(store: ErpStore): ChartPoint[] {
  const byCat = new Map<string, number>()
  for (const po of store.purchaseOrders.filter((p) => p.status !== 'Closed')) {
    const lines = po.lines?.length
      ? po.lines
      : [{ productId: po.productId, plannedQty: po.plannedQty ?? po.plannedLitres ?? 0, uom: po.uom, unitCost: po.unitCost }]
    for (const line of lines) {
      const product = store.products.find((p) => p.id === line.productId)
      const cat = product?.family || 'other'
      const label = categoryLabel(store, cat)
      byCat.set(label, (byCat.get(label) || 0) + line.plannedQty)
    }
  }
  return [...byCat.entries()].map(([label, value], i) => ({
    label,
    value,
    color: paletteColor(i),
  }))
}

/**
 * Date-based grouped spend (TZS) for key procurement categories over time.
 * Uses receipt postings × product unit cost (or PO unitCost).
 */
export function procurementSpendByCategoryOverTime(
  store: ErpStore,
  opts?: { range?: WorkspaceRange; categories?: string[] },
): GroupedChartDataset {
  const range = opts?.range || '30d'
  const wanted = opts?.categories || ['wine', 'bottles', 'closures', 'labels', 'cartons', 'ingredients']
  const byDayCat = new Map<string, Map<string, number>>()

  for (const r of store.receipts) {
    if (!inRange(r.postedAt, range)) continue
    const day = (r.postedAt || '').slice(0, 10)
    if (!day) continue
    const trip = store.trips.find((t) => t.id === r.tripId)
    const po = trip ? store.purchaseOrders.find((p) => p.id === trip.purchaseOrderId) : undefined
    const lot = store.incomingLots.find((l) => l.id === r.incomingLotId)
    const productId = lot?.productId || po?.productId
    if (!productId) continue
    const product = store.products.find((p) => p.id === productId)
    const cat = product?.family || 'other'
    if (!wanted.includes(cat) && wanted.length) continue
    const lineCost = po?.lines?.find((l) => l.productId === productId)?.unitCost
    const qty = r.measuredQty ?? r.measuredLitres ?? 0
    const spend = productCost(store, productId, qty, lineCost ?? po?.unitCost) / 1_000_000
    if (!byDayCat.has(day)) byDayCat.set(day, new Map())
    const row = byDayCat.get(day)!
    row.set(cat, (row.get(cat) || 0) + spend)
  }

  const dayKeys = densestDays(byDayCat, 8)
  const series = wanted
    .filter((cat) => dayKeys.some((d) => (byDayCat.get(d)?.get(cat) || 0) > 0))
    .map((cat, i) => ({
      id: cat,
      label: categoryLabel(store, cat),
      color: paletteColor(i),
      values: dayKeys.map((d) => Math.round((byDayCat.get(d)?.get(cat) || 0) * 100) / 100),
    }))

  return { categories: dayKeys.map(shortDate), series }
}

/** Date-based inbound qty by category (grouped bars). */
export function inboundByCategoryOverTime(
  store: ErpStore,
  opts?: { range?: WorkspaceRange; categories?: string[] },
): GroupedChartDataset {
  const range = opts?.range || '30d'
  const wanted = opts?.categories || ['wine', 'bottles', 'closures', 'labels', 'cartons']
  const byDayCat = new Map<string, Map<string, number>>()

  for (const r of store.receipts) {
    if (!inRange(r.postedAt, range)) continue
    const day = (r.postedAt || '').slice(0, 10)
    if (!day) continue
    const trip = store.trips.find((t) => t.id === r.tripId)
    const po = trip ? store.purchaseOrders.find((p) => p.id === trip.purchaseOrderId) : undefined
    const lot = store.incomingLots.find((l) => l.id === r.incomingLotId)
    const productId = lot?.productId || po?.productId
    const product = store.products.find((p) => p.id === productId)
    const cat = product?.family || 'other'
    if (wanted.length && !wanted.includes(cat)) continue
    if (!byDayCat.has(day)) byDayCat.set(day, new Map())
    const row = byDayCat.get(day)!
    row.set(cat, (row.get(cat) || 0) + (r.measuredQty ?? r.measuredLitres ?? 0))
  }

  const dayKeys = densestDays(byDayCat, 8)
  return {
    categories: dayKeys.map(shortDate),
    series: wanted
      .filter((cat) => dayKeys.some((d) => (byDayCat.get(d)?.get(cat) || 0) > 0))
      .map((cat, i) => ({
        id: cat,
        label: categoryLabel(store, cat),
        color: paletteColor(i),
        values: dayKeys.map((d) => byDayCat.get(d)?.get(cat) || 0),
      })),
  }
}

/** BOM cost composition for a work definition (multi-input spend share). */
export function bomCostMix(store: ErpStore, definitionId: string): ChartPoint[] {
  const wd = store.workDefinitions.find((d) => d.id === definitionId)
  if (!wd) return []
  return wd.inputs.map((input, i) => {
    const product = store.products.find((p) => p.id === input.productId)
    const cost = (product?.unitCost || 0) * input.qtyPerOutput
    return {
      label: product?.name?.slice(0, 14) || input.productId,
      value: Math.round(cost),
      color: paletteColor(i),
    }
  })
}

/**
 * Date-based production output by finished product (grouped bars).
 * Uses work-order closedAt and multi-output actual/planned qty.
 */
export function productionOutputByProductOverTime(
  store: ErpStore,
  opts?: { range?: WorkspaceRange },
): GroupedChartDataset {
  const range = opts?.range || '30d'
  const byDayProduct = new Map<string, Map<string, number>>()
  const productIds = new Set<string>()

  for (const wo of store.workOrders) {
    const at = wo.closedAt
    if (!at || !inRange(at, range)) continue
    const day = at.slice(0, 10)
    if (!byDayProduct.has(day)) byDayProduct.set(day, new Map())
    const row = byDayProduct.get(day)!
    const outs =
      wo.outputs?.length
        ? wo.outputs
        : [{ productId: wo.productId, actualQty: wo.outputBottles, plannedQty: wo.outputBottles, uom: 'ea' }]
    for (const out of outs) {
      const qty = out.actualQty ?? out.plannedQty ?? 0
      if (!qty) continue
      productIds.add(out.productId)
      row.set(out.productId, (row.get(out.productId) || 0) + qty)
    }
  }

  const dayKeys = [...byDayProduct.keys()].sort().slice(-8)
  const ids = [...productIds]
  return {
    categories: dayKeys.map(shortDate),
    series: ids.map((id, i) => {
      const product = store.products.find((p) => p.id === id)
      return {
        id,
        label: product?.name?.slice(0, 18) || id,
      color: paletteColor(i),
      values: dayKeys.map((d) => byDayProduct.get(d)?.get(id) || 0),
      }
    }),
  }
}

/** Group posted receipts into a recent daily inbound volume series. */
export function inboundVolumeSeries(
  store: ErpStore,
  opts?: { range?: WorkspaceRange; family?: WorkspaceFamily; supplierId?: string },
): ChartPoint[] {
  const range = opts?.range || 'all'
  const family = opts?.family || 'all'
  const supplierId = opts?.supplierId || 'all'
  const byDay = new Map<string, number>()
  for (const r of store.receipts) {
    if (!inRange(r.postedAt, range)) continue
    const trip = store.trips.find((t) => t.id === r.tripId)
    if (supplierId !== 'all' && trip?.supplierId !== supplierId) continue
    const po = trip ? store.purchaseOrders.find((p) => p.id === trip.purchaseOrderId) : undefined
    const lot = store.incomingLots.find((l) => l.id === r.incomingLotId)
    const productId = lot?.productId || po?.productId
    if (!matchesFamily(store, productId, family)) continue
    const key = (r.postedAt || '').slice(0, 10) || 'unknown'
    byDay.set(key, (byDay.get(key) || 0) + (r.measuredQty ?? r.measuredLitres ?? 0))
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-8)
    .map(([label, value]) => ({
      label: label.slice(5),
      value,
      color: value ? paletteColor(0) : paletteColor(3),
    }))
}

export function pipelineByStage(store: ErpStore): ChartPoint[] {
  const stages = [
    { id: 'Qualify', label: 'Qualify', color: paletteColor(2) },
    { id: 'Proposal', label: 'Proposal', color: paletteColor(0) },
    { id: 'Negotiation', label: 'Negotiation', color: paletteColor(1) },
  ] as const
  return stages.map((stage) => ({
    label: stage.label,
    value: Math.round(
      store.opportunities
        .filter((o) => o.status === 'Open' && o.stage === stage.id)
        .reduce((s, o) => s + o.amount, 0) / 1_000_000,
    ),
    color: stage.color,
  }))
}

export function crmFunnel(store: ErpStore): ChartPoint[] {
  return [
    { label: 'Leads', value: store.leads.length },
    { label: 'Qualified', value: store.leads.filter((l) => ['Qualified', 'Converted', 'Contacted'].includes(l.status)).length },
    { label: 'Opps', value: store.opportunities.filter((o) => o.status === 'Open').length },
    { label: 'Orders', value: store.salesOrders.filter((s) => s.status !== 'Draft').length },
    { label: 'Paid', value: store.invoices.filter((i) => i.status === 'Paid').length },
  ]
}

export function tankUtilization(store: ErpStore, family: WorkspaceFamily = 'all'): ChartPoint[] {
  return store.tanks
    .filter((t) => family === 'all' || t.productFamily === family)
    .map((t) => ({
      label: t.name.replace('Tank ', ''),
      value: Math.round((t.contentsL / Math.max(t.usableL, 1)) * 100),
      color: t.cleaningState === 'Needs CIP' ? paletteColor(4) : paletteColor(0),
    }))
}

export function qcStatusMix(
  store: ErpStore,
  opts?: { family?: WorkspaceFamily },
): ChartPoint[] {
  const family = opts?.family || 'all'
  const lots = [...store.incomingLots, ...store.finishedLots].filter((l) =>
    matchesFamily(store, l.productId, family),
  )
  const counts = new Map<string, number>()
  for (const lot of lots) {
    const key = 'qcStatus' in lot ? lot.qcStatus : 'Unknown'
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  return [...counts.entries()].map(([label, value], i) => ({
    label,
    value,
    color: QC_STATUS_COLORS[label] || paletteColor(i),
  }))
}

export function productionOutput(
  store: ErpStore,
  opts?: { family?: WorkspaceFamily },
): ChartPoint[] {
  const family = opts?.family || 'all'
  return store.workOrders
    .filter((w) => (w.outputBottles || 0) > 0 && matchesFamily(store, w.productId, family))
    .map((w) => ({
      label: w.id.replace('WO-', ''),
      value: w.outputBottles || 0,
      color: w.status === 'Closed' ? paletteColor(0) : paletteColor(3),
    }))
}

export function arAging(store: ErpStore): ChartPoint[] {
  const open = store.invoices.filter((i) => i.status !== 'Paid')
  return [
    { label: 'Open', value: open.filter((i) => i.status === 'Open').reduce((s, i) => s + (i.amount - i.paid), 0) / 1_000_000 },
    { label: 'Partial', value: open.filter((i) => i.status === 'Partially paid').reduce((s, i) => s + (i.amount - i.paid), 0) / 1_000_000 },
    { label: 'Overdue', value: open.filter((i) => i.status === 'Overdue').reduce((s, i) => s + (i.amount - i.paid), 0) / 1_000_000, color: paletteColor(4) },
  ].map((p, i) => ({
    ...p,
    value: Math.round(p.value * 10) / 10,
    color: p.color || paletteColor(i),
  }))
}

export function fulfillmentMix(store: ErpStore): ChartPoint[] {
  const statuses = ['Delivered', 'In transit', 'Picked', 'Draft']
  return statuses.map((status, i) => ({
    label: status,
    value:
      status === 'Draft'
        ? store.salesOrders.filter((s) => s.status === 'Draft').length
        : store.shipments.filter((s) => s.status === status).length,
    color: paletteColor(i),
  }))
}

export function actionTrend(store: ErpStore): ChartPoint[] {
  const open = store.actions.filter((a) => a.status === 'Open' || a.status === 'In progress').length
  return [
    { label: 'W-4', value: Math.max(open - 4, 2) },
    { label: 'W-3', value: Math.max(open - 2, 3) },
    { label: 'W-2', value: Math.max(open - 1, 4) },
    { label: 'W-1', value: open + 1 },
    { label: 'Now', value: open },
  ]
}

export function buildPriorities(store: ErpStore, filters?: DashboardFilters) {
  const lens = filters?.lens || 'all'
  const range = filters?.range || 'all'
  const family = filters?.family || 'all'
  const rows: { area: string; item: string; status: string; owner: string; href: string }[] = []

  if (lens === 'all' || lens === 'make') {
    for (const r of store.receipts.filter((x) => (x.varianceQty ?? x.varianceLitres ?? 0) !== 0 && inRange(x.postedAt, range)).slice(0, 2)) {
      const variance = xVariance(r)
      rows.push({
        area: 'Receiving',
        item: `${r.id} variance ${variance} ${r.uom || 'L'}`,
        status: 'Needs review',
        owner: 'Receiving',
        href: `/make-and-trace/procurement/receipts/${r.id}`,
      })
    }
    for (const ins of store.inspections.filter((i) => i.status === 'Pending').slice(0, 2)) {
      const lot = store.incomingLots.find((l) => l.id === ins.lotId) || store.finishedLots.find((l) => l.id === ins.lotId)
      if (lot && !matchesFamily(store, lot.productId, family)) continue
      rows.push({
        area: 'Quality',
        item: `${ins.lotId} awaiting inspection`,
        status: 'QC Hold',
        owner: 'Quality',
        href: `/make-and-trace/quality/inspections/${ins.id}`,
      })
    }
  }

  if (lens === 'all' || lens === 'sell') {
    for (const a of store.activities.filter((x) => x.status === 'Overdue').slice(0, 2)) {
      rows.push({
        area: 'CRM',
        item: a.subject,
        status: 'Overdue',
        owner: 'Sales',
        href: '/sell-and-settle/crm/activities',
      })
    }
  }

  if (lens === 'all' || lens === 'run') {
    for (const m of store.maintenanceWos.filter((x) => x.status !== 'Completed').slice(0, 2)) {
      rows.push({
        area: 'Maintenance',
        item: m.title,
        status: m.status,
        owner: 'Maintenance',
        href: '/run-and-improve/maintenance',
      })
    }
  }

  return rows.slice(0, 8)
}
