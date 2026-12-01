/**
 * Situation / exception queue — SAP Fiori Situation Handling + NetSuite Exception Management pattern.
 * Each row: what happened, impact, owner, suggested next action, deep link.
 */
import type { ErpStore, GoodsReceipt } from './types'
import {
  inRange,
  matchesFamily,
  type DashboardFilters,
} from './filters'

export type SituationSeverity = 'critical' | 'warning' | 'info'

export type Situation = {
  id: string
  /** Journey bucket for filtering / My Situations style grouping */
  journey: 'make' | 'sell' | 'run'
  area: string
  title: string
  /** Longer explanation (situation description) */
  detail: string
  status: string
  severity: SituationSeverity
  owner: string
  /** Business impact in plain language */
  impact: string
  /** Suggested next action (assistive, not fake AI) */
  suggestedAction: string
  href: string
  /** ISO timestamp when available for aging */
  occurredAt?: string
  /** Backward-compatible fields used by older overview mappers */
  item: string
  actionLabel: string
}

function xVariance(r: GoodsReceipt) {
  return r.varianceQty ?? r.varianceLitres ?? 0
}

function severityRank(s: SituationSeverity) {
  return s === 'critical' ? 0 : s === 'warning' ? 1 : 2
}

export function buildSituations(store: ErpStore, filters?: DashboardFilters): Situation[] {
  const lens = filters?.lens || 'all'
  const range = filters?.range || 'all'
  const family = filters?.family || 'all'
  const rows: Situation[] = []

  if (lens === 'all' || lens === 'make') {
    for (const r of store.receipts.filter(
      (x) => (x.varianceQty ?? x.varianceLitres ?? 0) !== 0 && inRange(x.postedAt, range),
    )) {
      const variance = xVariance(r)
      const abs = Math.abs(variance)
      const critical = abs >= 20
      rows.push({
        id: `recv-${r.id}`,
        journey: 'make',
        area: 'Receiving',
        title: `${r.id} receiving variance`,
        detail: `Posted variance of ${variance} ${r.uom || 'L'} vs dispatched quantity — reconcile before QC release.`,
        status: 'Needs review',
        severity: critical ? 'critical' : 'warning',
        owner: 'Receiving',
        impact: critical
          ? `Material discrepancy ${abs} ${r.uom || 'L'} may skew tank balances and cost.`
          : `Small variance (${abs} ${r.uom || 'L'}) still needs sign-off for audit.`,
        suggestedAction: 'Open receipt, confirm weighbridge evidence, accept or adjust lot qty',
        href: `/make-and-trace/procurement/receipts/${r.id}`,
        occurredAt: r.postedAt,
        item: `${r.id} variance ${variance} ${r.uom || 'L'}`,
        actionLabel: 'Review variance',
      })
    }

    for (const po of store.purchaseOrders.filter((p) => p.status === 'Needs review')) {
      rows.push({
        id: `po-approve-${po.id}`,
        journey: 'make',
        area: 'Approvals',
        title: `${po.id} awaiting approval`,
        detail: 'Purchase order is gated on Needs review — approve to unlock inbound scheduling.',
        status: 'Needs review',
        severity: 'warning',
        owner: 'Procurement',
        impact: 'Inbound trips cannot be treated as firm until the PO is approved.',
        suggestedAction: 'Approve or cancel the purchase order',
        href: `/make-and-trace/procurement/purchase-orders/${po.id}`,
        occurredAt: po.createdAt,
        item: `${po.id} awaiting approval`,
        actionLabel: 'Approve PO',
      })
    }

    for (const req of store.requisitions.filter((r) => r.status === 'Submitted')) {
      rows.push({
        id: `req-approve-${req.id}`,
        journey: 'make',
        area: 'Approvals',
        title: `${req.id} awaiting approval`,
        detail: 'Requisition submitted — approve to convert into a purchase order.',
        status: 'Submitted',
        severity: 'info',
        owner: 'Procurement',
        impact: 'Buying cycle is blocked until approval.',
        suggestedAction: 'Approve requisition or send back to draft',
        href: '/make-and-trace/procurement/requisitions',
        occurredAt: req.createdAt,
        item: `${req.id} awaiting approval`,
        actionLabel: 'Approve req',
      })
    }

    for (const ins of store.inspections.filter((i) => i.status === 'Pending')) {
      const lot =
        store.incomingLots.find((l) => l.id === ins.lotId) ||
        store.finishedLots.find((l) => l.id === ins.lotId)
      if (lot && !matchesFamily(store, lot.productId, family)) continue
      rows.push({
        id: `qc-${ins.id}`,
        journey: 'make',
        area: 'Quality',
        title: `${ins.lotId} awaiting disposition`,
        detail: 'Inspection still Pending — lot remains on QC hold until disposition.',
        status: 'QC Hold',
        severity: 'critical',
        owner: 'Quality',
        impact: 'Held lots cannot enter production or sales allocation.',
        suggestedAction: 'Complete inspection and set disposition',
        href: `/make-and-trace/quality/inspections/${ins.id}`,
        item: `${ins.lotId} awaiting inspection`,
        actionLabel: 'Dispose lot',
      })
    }

    for (const wo of store.workOrders.filter((w) => w.status === 'Released' || w.status === 'In progress').slice(0, 3)) {
      const released = wo.status === 'Released'
      rows.push({
        id: `wo-${wo.id}`,
        journey: 'make',
        area: 'Production',
        title: released ? `${wo.id} ready to execute` : `${wo.id} in progress`,
        detail: released
          ? 'Work order is Released — start execution when materials and tanks are ready.'
          : 'Work order is In progress — close when outputs are posted.',
        status: wo.status,
        severity: 'info',
        owner: 'Production',
        impact: released
          ? 'Released capacity is idle until execution starts.'
          : 'Open production WIP until the WO is closed.',
        suggestedAction: released ? 'Start shop-floor execution' : 'Complete and close work order',
        href: `/make-and-trace/production/work-orders/${wo.id}`,
        item: released ? `${wo.id} ready to execute` : `${wo.id} in progress`,
        actionLabel: released ? 'Start WO' : 'Close WO',
      })
    }
  }

  if (lens === 'all' || lens === 'sell') {
    for (const a of store.activities.filter((x) => x.status === 'Overdue')) {
      rows.push({
        id: `crm-${a.id}`,
        journey: 'sell',
        area: 'CRM',
        title: a.subject,
        detail: 'CRM activity is Overdue — follow up before the opportunity cools.',
        status: 'Overdue',
        severity: 'warning',
        owner: 'Sales',
        impact: 'Pipeline conversion risk on associated account.',
        suggestedAction: 'Log outcome or reschedule the activity',
        href: '/sell-and-settle/crm/activities',
        item: a.subject,
        actionLabel: 'Follow up',
      })
    }

    for (const inv of store.invoices.filter((i) => i.status === 'Overdue' || (i.status === 'Open' && i.paid === 0 && i.amount > 0))) {
      const open = inv.amount - inv.paid
      if (open <= 0) continue
      const overdue = inv.status === 'Overdue'
      rows.push({
        id: `ar-${inv.id}`,
        journey: 'sell',
        area: 'Collections',
        title: `${inv.id} outstanding ${Math.round(open / 1_000_000)}M TZS`,
        detail: overdue
          ? 'Invoice flagged Overdue — collect or escalate credit.'
          : 'Open invoice with no cash applied.',
        status: inv.status,
        severity: overdue ? 'critical' : 'warning',
        owner: 'Finance',
        impact: `AR exposure ${Math.round(open / 1_000_000)}M TZS.`,
        suggestedAction: 'Record payment or contact account',
        href: `/sell-and-settle/finance/invoices/${inv.id}`,
        item: `${inv.id} outstanding`,
        actionLabel: 'Collect',
      })
    }
  }

  if (lens === 'all' || lens === 'run') {
    for (const m of store.maintenanceWos.filter((x) => x.status !== 'Completed')) {
      const critical = /high|critical/i.test(m.priority)
      rows.push({
        id: `maint-${m.id}`,
        journey: 'run',
        area: 'Maintenance',
        title: m.title,
        detail: `Maintenance WO ${m.id} is ${m.status} (${m.priority} priority).`,
        status: m.status,
        severity: critical ? 'critical' : 'warning',
        owner: 'Maintenance',
        impact: critical
          ? 'High-priority asset risk — downtime may stop Make.'
          : 'Open maintenance work still on the board.',
        suggestedAction: 'Open WO and advance status',
        href: '/run-and-improve/maintenance/work-orders',
        item: m.title,
        actionLabel: 'Work WO',
      })
    }

    for (const ex of store.attendanceExceptions.filter((e) => e.status !== 'Resolved').slice(0, 3)) {
      rows.push({
        id: `att-${ex.id}`,
        journey: 'run',
        area: 'Workforce',
        title: `Attendance · ${ex.issue}`,
        detail: `${ex.date} — exception still open.`,
        status: ex.status,
        severity: 'info',
        owner: 'Workforce',
        impact: 'Payroll / shift coverage may be wrong until resolved.',
        suggestedAction: 'Review exception and resolve',
        href: '/run-and-improve/workforce/exceptions',
        item: ex.issue,
        actionLabel: 'Resolve',
      })
    }
  }

  return rows
    .sort((a, b) => severityRank(a.severity) - severityRank(b.severity) || a.area.localeCompare(b.area))
    .slice(0, 12)
}

/** Assistive insight bullets derived from situations + KPI signals (deterministic, not LLM chrome). */
export function buildAssistInsights(store: ErpStore, situations: Situation[]): string[] {
  const insights: string[] = []
  const critical = situations.filter((s) => s.severity === 'critical')
  if (critical.length) {
    insights.push(
      `${critical.length} critical exception${critical.length === 1 ? '' : 's'} need an owner decision first — start with ${critical[0]!.title}.`,
    )
  }
  const approvals = situations.filter((s) => s.area === 'Approvals')
  if (approvals.length) {
    insights.push(
      `${approvals.length} approval gate${approvals.length === 1 ? '' : 's'} blocking Make (requisitions / POs).`,
    )
  }
  const holds =
    store.incomingLots.filter((l) => l.qcStatus === 'QC Hold').length +
    store.finishedLots.filter((l) => l.qcStatus === 'QC Hold').length
  if (holds > 0) {
    insights.push(`${holds} lot${holds === 1 ? '' : 's'} on QC hold — disposition before allocating stock.`)
  }
  const overdueAr = store.invoices.filter((i) => i.status === 'Overdue').length
  if (overdueAr) {
    insights.push(`${overdueAr} overdue invoice${overdueAr === 1 ? '' : 's'} in collections.`)
  }
  if (!insights.length) {
    insights.push('No critical exceptions in the current lens — keep scanning charts for drift.')
  }
  return insights.slice(0, 4)
}
