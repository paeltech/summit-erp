import { ensureStore } from '../../../domain/store'
import { availableActions } from '../../../domain/workflows'
import type { WorkflowMachine } from '../../../domain/status-machines'
import { requireUser } from '../../../utils/session'

const MACHINES = new Set([
  'requisition',
  'purchaseOrder',
  'inspection',
  'workOrder',
  'invoice',
  'opportunity',
])

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const machine = getRouterParam(event, 'machine') || ''
  const id = getRouterParam(event, 'id') || ''
  if (!MACHINES.has(machine)) {
    throw createError({ statusCode: 400, statusMessage: 'Unknown workflow machine' })
  }
  const store = await ensureStore()
  return {
    machine,
    id,
    actions: availableActions(store, machine as WorkflowMachine, id),
  }
})
