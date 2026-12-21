import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { bomCostMix, productionOutput, productionOutputByProductOverTime } from '../../domain/charts'
import { inRange, parseDashboardFilters } from '../../domain/filters'
import { workOrderDate } from '../../domain/dates'
import { listCreateableProducts } from '../../domain/work-orders'
import { resolveItemUom } from '../../domain/measure'

function measureLabel(uom?: string | null) {
  const key = String(uom || '')
    .trim()
    .toLowerCase()
  if (!key) return ''
  if (key === 'l' || key === 'lt' || key === 'ltr' || key === 'litre' || key === 'litres' || key === 'liter' || key === 'liters') {
    return 'litres'
  }
  if (key === 'ea' || key === 'each' || key === 'count' || key === 'pc' || key === 'pcs' || key === 'unit' || key === 'units') {
    return 'count'
  }
  if (key === 'kg' || key === 'kilogram' || key === 'kilograms') return 'kg'
  if (key === 'case' || key === 'cases' || key === 'cs') return 'cases'
  return String(uom).trim()
}

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'production.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const productName = (id: string) => store.products.find((p) => p.id === id)?.name || id

  const workOrders = store.workOrders.filter((w) => inRange(workOrderDate(store, w.id), filters.range))
  const open = workOrders.filter((w) => !['Closed', 'Complete'].includes(w.status))

  return {
    kpis: [
      { label: 'Open work orders', value: open.length, href: '/make-and-trace/production' },
      { label: 'Approved definitions', value: store.workDefinitions.filter((d) => d.status === 'Approved').length, href: '/make-and-trace/production/definitions' },
      { label: 'Bottles produced', value: workOrders.reduce((s, w) => s + (w.outputBottles || 0), 0), href: '/make-and-trace/production' },
      { label: 'Finished lots', value: store.finishedLots.filter((l) => inRange(workOrderDate(store, l.workOrderId), filters.range)).length, href: '/make-and-trace/inventory' },
    ],
    outputChart: productionOutput({ ...store, workOrders }),
    outputByProductOverTime: productionOutputByProductOverTime(store, { range: filters.range }),
    workOrders: workOrders.map((w) => {
      const product = store.products.find((p) => p.id === w.productId)
      const uom = w.uom || w.outputs?.find((row) => row.productId === w.productId)?.uom || resolveItemUom(store, w.productId) || 'L'
      return {
        ...w,
        date: workOrderDate(store, w.id),
        product: productName(w.productId),
        description: w.description || product?.name || productName(w.productId),
        sku: product?.sku,
        brand: product?.brand,
        vintage: product?.vintage,
        origin: product?.origin,
        uom,
        measure: measureLabel(uom),
        inputCount: w.inputs?.length || 0,
        outputCount: w.outputs?.length || 0,
        inputs: (w.inputs || []).map((i) => ({
          ...i,
          product: productName(i.productId),
        })),
        outputs: (w.outputs || []).map((o) => ({
          ...o,
          product: productName(o.productId),
        })),
        inputsSummary: (w.inputs || [])
          .map((i) => `${productName(i.productId)} ${i.actualQty ?? i.plannedQty} ${i.uom}`)
          .join(' · '),
        outputsSummary: (w.outputs || [])
          .map((o) => `${productName(o.productId)} ${o.actualQty ?? o.plannedQty} ${o.uom}`)
          .join(' · '),
        href: `/make-and-trace/production/work-orders/${w.id}`,
      }
    }),
    definitions: store.workDefinitions.map((d) => ({
      ...d,
      product: productName(d.productId),
      inputCount: d.inputs.length,
      outputCount: d.outputs.length,
      inputsSummary: d.inputs
        .map((i) => `${productName(i.productId)} ${i.qtyPerOutput} ${i.uom}/out`)
        .join(' · '),
      outputsSummary: d.outputs
        .map((o) => `${productName(o.productId)}${o.isPrimary ? ' (primary)' : ''} ×${o.yieldRatio}`)
        .join(' · '),
      inputsDetail: d.inputs.map((i) => ({
        ...i,
        product: productName(i.productId),
        unitCost: store.products.find((p) => p.id === i.productId)?.unitCost || 0,
      })),
      outputsDetail: d.outputs.map((o) => ({
        ...o,
        product: productName(o.productId),
      })),
      bomCostChart: bomCostMix(store, d.id),
    })),
    tanks: store.tanks.filter((t) => t.contentsL > 0),
    createableProducts: listCreateableProducts(store),
  }
})
