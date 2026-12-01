import { useStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'
import { assertCan } from '../../../domain/permissions'
import { formatSkuLabelLine, formatUnitLabelLine } from '../../../domain/labeling'
import { materialsConsumedForFinishedLot } from '../../../domain/inventory-lineage'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'inventory.read')
  const id = getRouterParam(event, 'id')
  const store = useStore()
  const lot = store.finishedLots.find((l) => l.id === id)
  if (!lot) {
    throw createError({ statusCode: 404, statusMessage: 'Finished lot not found' })
  }
  const product = store.products.find((p) => p.id === lot.productId)
  const labeling = store.config.labeling
  const materials = materialsConsumedForFinishedLot(store, lot)
  const workOrder = store.workOrders.find((w) => w.id === lot.workOrderId)
  const definition = store.workDefinitions.find((d) => d.id === workOrder?.definitionId)
  const unitLabels = store.unitLabels
    .filter((l) => l.lotId === lot.id)
    .filter((l) => {
      if (l.unitType === 'bottle') return labeling.bottleQrEnabled
      if (l.unitType === 'pack') return labeling.packQrEnabled
      return labeling.palletQrEnabled
    })
    .map((l) => ({
      ...l,
      labelLine: product ? formatUnitLabelLine(labeling, product, l) : l.uniqueId,
    }))

  return {
    labeling,
    lot: {
      ...lot,
      product: product?.name || lot.productId,
      productSku: product?.sku,
      productHref: product ? `/make-and-trace/inventory/products/${product.id}` : undefined,
      workOrderHref: `/make-and-trace/production/work-orders/${lot.workOrderId}`,
      definitionId: definition?.id,
      definitionHref: definition ? '/make-and-trace/production/definitions' : undefined,
    },
    product: product
      ? {
          ...product,
          labelLine: formatSkuLabelLine(labeling, product),
        }
      : null,
    producedFrom: materials,
    unitLabels,
  }
})
