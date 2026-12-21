import { newId, postEvent } from '../utils/posting'
import { resolveItemUom } from './measure'
import type { ErpStore, User, WorkDefinition, WorkOrder, WorkOrderInput, WorkOrderOutput } from './types'

export type CreateWorkOrderInput = {
  productId: string
  definitionId?: string
  targetQty: number
  description?: string
}

function roundQty(qty: number, uom: string) {
  if (uom === 'ea') return Math.round(qty)
  return Number(qty.toFixed(4))
}

export function scaleBomForTarget(definition: WorkDefinition, targetQty: number) {
  const inputs: WorkOrderInput[] = definition.inputs.map((row) => ({
    productId: row.productId,
    plannedQty: roundQty(row.qtyPerOutput * targetQty, row.uom),
    uom: row.uom,
  }))
  const outputs: WorkOrderOutput[] = definition.outputs.map((row) => ({
    productId: row.productId,
    plannedQty: roundQty(row.yieldRatio * targetQty, row.uom),
    uom: row.uom,
  }))
  return { inputs, outputs }
}

export function approvedDefinitionFor(store: ErpStore, productId: string, definitionId?: string) {
  if (definitionId) {
    return store.workDefinitions.find((row) => row.id === definitionId)
  }
  return store.workDefinitions.find((row) => row.productId === productId && row.status === 'Approved')
}

export function listCreateableProducts(store: ErpStore) {
  return store.products
    .filter((product) => product.itemType === 'finished_good' && String(product.status).toLowerCase() === 'approved')
    .filter((product) => store.workDefinitions.some((def) => def.productId === product.id && def.status === 'Approved'))
    .map((product) => {
      const definition = approvedDefinitionFor(store, product.id)
      const primary = definition?.outputs.find((row) => row.isPrimary) || definition?.outputs[0]
      return {
        id: product.id,
        name: product.name,
        sku: product.sku,
        brand: product.brand,
        vintage: product.vintage,
        origin: product.origin,
        abv: product.abv,
        fillMl: product.fillMl,
        uom: primary?.uom || product.uom,
        definitionId: definition?.id,
      }
    })
}

export function assertCreateWorkOrderInput(store: ErpStore, input: CreateWorkOrderInput) {
  const product = store.products.find((row) => row.id === input.productId)
  if (!product) throw new Error('Product not found')
  if (product.itemType !== 'finished_good') throw new Error('Work orders require a finished good')
  if (String(product.status).toLowerCase() !== 'approved') throw new Error('Product must be approved')

  const targetQty = Number(input.targetQty)
  if (!Number.isFinite(targetQty) || targetQty <= 0) throw new Error('Target quantity must be positive')

  const definition = approvedDefinitionFor(store, product.id, input.definitionId)
  if (!definition) throw new Error('Approved work definition not found')
  if (definition.status !== 'Approved') throw new Error('Work definition must be approved')
  if (definition.productId !== product.id) throw new Error('Work definition does not match the product')
  return { product, definition, targetQty }
}

export function createWorkOrder(store: ErpStore, user: User, input: CreateWorkOrderInput): WorkOrder {
  const { product, definition, targetQty } = assertCreateWorkOrderInput(store, input)

  const primary = definition.outputs.find((row) => row.isPrimary) || definition.outputs[0]
  const uom = primary?.uom || resolveItemUom(store, product.id) || 'L'
  const scaled = scaleBomForTarget(definition, targetQty)
  const description = String(input.description || '').trim() || product.name

  const workOrder: WorkOrder = {
    id: newId('WO'),
    productId: product.id,
    definitionId: definition.id,
    definitionVersion: definition.version,
    targetLitres: targetQty,
    status: 'Draft',
    description,
    uom,
    createdAt: new Date().toISOString(),
    inputs: scaled.inputs,
    outputs: scaled.outputs,
  }

  store.workOrders.unshift(workOrder)
  postEvent(user, {
    type: 'WorkOrderCreated',
    sourceType: 'WorkOrder',
    sourceId: workOrder.id,
    payload: {
      productId: product.id,
      definitionId: definition.id,
      targetQty,
      uom,
      description,
    },
  })
  return workOrder
}
