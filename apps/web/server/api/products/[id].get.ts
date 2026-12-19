import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { formatSkuLabelLine, formatUnitLabelLine } from '../../domain/labeling'
import { finishedLotDate } from '../../domain/dates'
import { inRange, parseDashboardFilters } from '../../domain/filters'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'inventory.read')
  const id = getRouterParam(event, 'id')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const product = store.products.find((p) => p.id === id)
  if (!product) {
    throw createError({ statusCode: 404, statusMessage: 'Product not found' })
  }
  const labeling = store.config.labeling
  const unitLabels = store.unitLabels
    .filter((l) => l.productId === product.id)
    .map((l) => ({
      ...l,
      labelLine: formatUnitLabelLine(labeling, product, l),
      lotHref: `/make-and-trace/inventory/lots/${l.lotId}`,
    }))

  return {
    labeling,
    product: {
      ...product,
      categoryLabel:
        store.config.productCategories.find((c) => c.id === product.family)?.label || product.family,
      labelLine: formatSkuLabelLine(labeling, product),
    },
    unitLabels,
    finishedLots: store.finishedLots
      .filter((l) => l.productId === product.id)
      .filter((l) => inRange(finishedLotDate(store, l.id), filters.range))
      .map((l) => ({
        id: l.id,
        bottles: l.bottles,
        qcStatus: l.qcStatus,
        available: l.quantities.available,
        date: finishedLotDate(store, l.id),
        href: `/make-and-trace/inventory/lots/${l.id}`,
      })),
  }
})
