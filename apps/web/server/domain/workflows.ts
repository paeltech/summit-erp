/**
 * Apply a status-machine transition to a store aggregate and journal it.
 */
import { assertTransition, listTransitions, type WorkflowMachine } from './status-machines'
import type { ErpStore, User } from './types'
import { postEvent } from '../utils/posting'

type Target = { collection: keyof ErpStore; sourceType: string }

const TARGETS: Record<WorkflowMachine, Target> = {
  requisition: { collection: 'requisitions', sourceType: 'Requisition' },
  purchaseOrder: { collection: 'purchaseOrders', sourceType: 'PurchaseOrder' },
  inspection: { collection: 'inspections', sourceType: 'Inspection' },
  workOrder: { collection: 'workOrders', sourceType: 'WorkOrder' },
  invoice: { collection: 'invoices', sourceType: 'Invoice' },
  opportunity: { collection: 'opportunities', sourceType: 'Opportunity' },
}

export function applyWorkflowTransition(
  store: ErpStore,
  actor: User,
  input: {
    machine: WorkflowMachine
    id: string
    action: string
    note?: string
    idempotencyKey?: string
  },
) {
  const target = TARGETS[input.machine]
  if (!target) throw new Error(`Unknown workflow machine: ${input.machine}`)

  const list = store[target.collection] as Array<{ id: string; status: string }>
  const idx = list.findIndex((row) => row.id === input.id)
  if (idx < 0) throw new Error(`${target.sourceType} ${input.id} not found`)

  const row = list[idx]!
  const transition = assertTransition(input.machine, row.status, input.action)
  const from = row.status
  row.status = transition.to

  const posted = postEvent(actor, {
    type: 'WorkflowTransition',
    sourceType: target.sourceType,
    sourceId: row.id,
    idempotencyKey: input.idempotencyKey,
    payload: {
      machine: input.machine,
      action: input.action,
      from,
      to: transition.to,
      label: transition.label,
      note: input.note || null,
    },
  })

  return {
    id: row.id,
    machine: input.machine,
    from,
    to: transition.to,
    action: input.action,
    label: transition.label,
    reused: posted.reused,
    event: posted.event,
  }
}

export function availableActions(store: ErpStore, machine: WorkflowMachine, id: string) {
  const target = TARGETS[machine]
  const list = store[target.collection] as Array<{ id: string; status: string }>
  const row = list.find((r) => r.id === id)
  if (!row) return []
  return listTransitions(machine, row.status)
}
