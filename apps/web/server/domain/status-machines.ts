/**
 * Explicit status machines for approval / exception flows.
 * Inspired by Tailor schema-defined states and SAP/NetSuite approval gates.
 * Pure domain — no schema migration; statuses already live on jsonb records.
 */

export type WorkflowMachine =
  | 'requisition'
  | 'purchaseOrder'
  | 'inspection'
  | 'workOrder'
  | 'invoice'
  | 'opportunity'

export type StatusTransition = {
  from: string
  to: string
  action: string
  label: string
  /** When true, surfaces in executive / journey decision queues. */
  decision?: boolean
}

const MACHINES: Record<WorkflowMachine, StatusTransition[]> = {
  requisition: [
    { from: 'Draft', to: 'Submitted', action: 'submit', label: 'Submit for approval', decision: true },
    { from: 'Submitted', to: 'Approved', action: 'approve', label: 'Approve requisition', decision: true },
    { from: 'Submitted', to: 'Rejected', action: 'reject', label: 'Reject requisition', decision: true },
    { from: 'Approved', to: 'Ordered', action: 'convert', label: 'Convert to PO' },
  ],
  purchaseOrder: [
    { from: 'Needs review', to: 'Open', action: 'approve', label: 'Approve purchase order', decision: true },
    { from: 'Needs review', to: 'Cancelled', action: 'cancel', label: 'Cancel purchase order', decision: true },
    { from: 'Open', to: 'Closed', action: 'close', label: 'Close purchase order' },
    { from: 'Open', to: 'Cancelled', action: 'cancel', label: 'Cancel purchase order' },
  ],
  inspection: [
    { from: 'Pending', to: 'Complete', action: 'complete', label: 'Complete inspection', decision: true },
  ],
  workOrder: [
    { from: 'Draft', to: 'Released', action: 'release', label: 'Release to floor', decision: true },
    { from: 'Released', to: 'In progress', action: 'start', label: 'Start execution', decision: true },
    { from: 'In progress', to: 'Closed', action: 'complete', label: 'Close work order' },
    { from: 'Released', to: 'Closed', action: 'complete', label: 'Close work order' },
  ],
  invoice: [
    { from: 'Open', to: 'Partially paid', action: 'partial_pay', label: 'Apply partial payment' },
    { from: 'Open', to: 'Paid', action: 'pay', label: 'Mark paid' },
    { from: 'Partially paid', to: 'Paid', action: 'pay', label: 'Mark paid' },
    { from: 'Open', to: 'Overdue', action: 'mark_overdue', label: 'Flag overdue', decision: true },
  ],
  opportunity: [
    { from: 'Open', to: 'Won', action: 'win', label: 'Mark won' },
    { from: 'Open', to: 'Lost', action: 'lose', label: 'Mark lost' },
  ],
}

export function listTransitions(machine: WorkflowMachine, fromStatus: string): StatusTransition[] {
  return (MACHINES[machine] || []).filter((t) => t.from === fromStatus)
}

export function resolveTransition(
  machine: WorkflowMachine,
  fromStatus: string,
  action: string,
): StatusTransition | undefined {
  return listTransitions(machine, fromStatus).find((t) => t.action === action)
}

export function assertTransition(
  machine: WorkflowMachine,
  fromStatus: string,
  action: string,
): StatusTransition {
  const hit = resolveTransition(machine, fromStatus, action)
  if (!hit) {
    throw new Error(`Invalid ${machine} transition: ${fromStatus} → ${action}`)
  }
  return hit
}

export function machineCatalog() {
  return Object.fromEntries(
    (Object.keys(MACHINES) as WorkflowMachine[]).map((key) => [key, MACHINES[key]]),
  )
}
