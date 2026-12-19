import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { arAging } from '../../domain/charts'
import {
  facilityInScope,
  matchesAccount,
  matchesSearch,
  matchesStatus,
  inRange,
  parseDashboardFilters,
} from '../../domain/filters'
import { invoiceDate } from '../../domain/dates'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const accountName = (id: string) => store.accounts.find((a) => a.id === id)?.name || id

  if (!facilityInScope(store, filters.facilityId)) {
    return { filters, kpis: [], arChart: [], invoiceChart: [], invoices: [] }
  }

  const invoices = store.invoices
    .filter((inv) => matchesAccount(store.accounts.find((a) => a.id === inv.accountId), filters))
    .filter((inv) => matchesStatus(inv.status, filters.status))
    .filter((inv) => matchesSearch([inv.id, accountName(inv.accountId), inv.status], filters.q))
    .filter((inv) => inRange(invoiceDate(store, inv.id), filters.range))

  const outstanding = invoices.reduce((s, i) => s + (i.amount - i.paid), 0)
  const scoped = { ...store, invoices }

  return {
    filters,
    kpis: [
      {
        label: 'AR outstanding',
        value: Math.round(outstanding / 1_000_000),
        delta: 'Metric · ar-outstanding',
        href: '/sell-and-settle/finance',
        suffix: 'M TZS',
      },
      {
        label: 'Open invoices',
        value: invoices.filter((i) => i.status !== 'Paid').length,
        href: '/sell-and-settle/finance',
      },
      {
        label: 'Collected (paid)',
        value: Math.round(invoices.reduce((s, i) => s + i.paid, 0) / 1_000_000),
        suffix: 'M TZS',
        href: '/sell-and-settle/finance/payments',
      },
      {
        label: 'Overdue',
        value: invoices.filter((i) => i.status === 'Overdue').length,
        href: '/sell-and-settle/finance',
      },
    ],
    arChart: arAging(scoped),
    invoiceChart: invoices.map((inv) => ({
      label: inv.id.replace('INV-2610-', ''),
      value: Math.round((inv.amount - inv.paid) / 1_000_000),
      color: inv.status === 'Overdue' ? 'var(--color-chart-5)' : 'var(--color-chart-1)',
    })),
    invoices: invoices.map((inv) => ({
      ...inv,
      account: accountName(inv.accountId),
      balance: inv.amount - inv.paid,
      date: invoiceDate(store, inv.id),
    })),
  }
})
