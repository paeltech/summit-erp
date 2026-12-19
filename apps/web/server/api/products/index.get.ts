import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { formatSkuLabelLine } from '../../domain/labeling'
import {
  facilityInScope,
  matchesFamily,
  matchesSearch,
  matchesStatus,
  parseDashboardFilters,
} from '../../domain/filters'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'inventory.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const labeling = store.config.labeling

  if (!facilityInScope(store, filters.facilityId)) {
    return { filters, labeling, products: [] }
  }

  const products = store.products
    .filter((p) => matchesFamily(store, p.id, filters.family))
    .filter((p) => matchesStatus(p.status, filters.status))
    .filter((p) => matchesSearch([p.sku, p.name, p.barcode, p.id, p.family, p.brand], filters.q))

  return {
    filters,
    labeling,
    products: products.map((p) => ({
      ...p,
      categoryLabel:
        store.config.productCategories.find((c) => c.id === p.family)?.label || p.family,
      labelLine: formatSkuLabelLine(labeling, p),
      href: `/make-and-trace/inventory/products/${p.id}`,
    })),
  }
})
