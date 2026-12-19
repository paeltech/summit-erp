import { useStore } from '../../domain/store'
import { ingestWebsiteEnquiries } from '../../db/enquiry-intake'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { crmFunnel, pipelineByStage } from '../../domain/charts'
import { paletteColor } from '../../../lib/chart-format'
import {
  facilityInScope,
  inRange,
  matchesAccount,
  matchesSearch,
  matchesStatus,
  parseDashboardFilters,
} from '../../domain/filters'
import { opportunityDate, salesOrderDate } from '../../domain/dates'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.read')
  await ingestWebsiteEnquiries()
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)

  if (!facilityInScope(store, filters.facilityId)) {
    return {
      filters,
      kpis: [],
      pipelineChart: [],
      overdueChart: [],
      funnelChart: [],
      accounts: [],
      contacts: [],
      leads: [],
      opportunities: [],
      activities: [],
      campaigns: [],
      salesOrders: [],
      stages: ['Qualify', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'],
    }
  }

  const accountsInScope = store.accounts.filter(
    (a) =>
      matchesAccount(a, filters) &&
      matchesStatus(a.status, filters.status) &&
      matchesSearch([a.name, a.id, a.region, a.type], filters.q),
  )
  const accountIds = new Set(accountsInScope.map((a) => a.id))

  const openOpps = store.opportunities
    .filter((o) => o.status === 'Open')
    .filter((o) => {
      if (!o.accountId) return filters.region === 'all' && filters.accountType === 'all'
      const acc = store.accounts.find((a) => a.id === o.accountId)
      return matchesAccount(acc, filters)
    })
    .filter((o) => matchesSearch([o.name, o.id, o.stage], filters.q))
    .filter((o) => inRange(o.expectedClose, filters.range))

  const pipelineValue = openOpps.reduce((s, o) => s + o.amount, 0)
  const overdue = store.activities.filter((a) => {
    if (a.status !== 'Overdue') return false
    if (!a.accountId) return true
    const acc = store.accounts.find((x) => x.id === a.accountId)
    return matchesAccount(acc, filters) && inRange(a.dueAt, filters.range)
  })
  const stages = ['Qualify', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'] as const

  const ownerName = (id: string) => store.users.find((u) => u.id === id)?.name || id
  const accountName = (id?: string) => (id ? store.accounts.find((a) => a.id === id)?.name || id : '—')

  const pipelineChart = stages
    .filter((s) => s === 'Qualify' || s === 'Proposal' || s === 'Negotiation')
    .map((stage, i) => ({
      label: stage,
      value: Math.round(
        openOpps.filter((o) => o.stage === stage).reduce((s, o) => s + o.amount, 0) / 1_000_000,
      ),
      color: paletteColor(i),
    }))

  const leads = store.leads.filter(
    (l) =>
      matchesStatus(l.status, filters.status) &&
      matchesSearch([l.name, l.company, l.email, l.id], filters.q),
  )

  const campaigns = store.campaigns.filter(
    (c) =>
      matchesStatus(c.status, filters.status) &&
      matchesSearch([c.name, c.channel, c.id], filters.q),
  )

  return {
    filters,
    kpis: [
      {
        label: 'Open pipeline',
        value: Math.round(pipelineValue / 1_000_000),
        delta: 'Metric · pipeline-value',
        href: '/sell-and-settle/crm/pipeline',
        suffix: 'M TZS',
      },
      {
        label: 'Active accounts',
        value: accountsInScope.filter((a) => a.status === 'Active').length,
        href: '/sell-and-settle/crm/accounts',
      },
      {
        label: 'Open leads',
        value: leads.filter((l) => l.status !== 'Converted').length,
        href: '/sell-and-settle/crm/leads',
      },
      {
        label: 'Overdue activities',
        value: overdue.length,
        delta: 'Metric · crm-overdue-activities',
        href: '/sell-and-settle/crm/activities',
      },
      {
        label: 'Active campaigns',
        value: campaigns.filter((c) => c.status === 'Active').length,
        href: '/sell-and-settle/crm/campaigns',
      },
      {
        label: 'Open orders',
        value: store.salesOrders.filter(
          (s) =>
            !['Delivered', 'Draft'].includes(s.status) &&
            matchesAccount(store.accounts.find((a) => a.id === s.accountId), filters) &&
            matchesStatus(s.status, filters.status) &&
            inRange(salesOrderDate(store, s.id), filters.range),
        ).length,
        href: '/sell-and-settle/crm/orders',
      },
    ],
    pipelineChart: pipelineChart.length ? pipelineChart : pipelineByStage(store),
    overdueChart: [
      { label: 'Call', value: overdue.filter((a) => a.type === 'call').length },
      { label: 'Meeting', value: overdue.filter((a) => a.type === 'meeting').length },
      { label: 'Task', value: overdue.filter((a) => a.type === 'task').length },
      { label: 'Note', value: overdue.filter((a) => a.type === 'note').length },
    ],
    funnelChart: crmFunnel({
      ...store,
      accounts: accountsInScope,
      opportunities: openOpps,
      leads,
      salesOrders: store.salesOrders.filter((so) =>
        matchesAccount(store.accounts.find((a) => a.id === so.accountId), filters),
      ),
    }),
    accounts: accountsInScope.map((a) => ({
      ...a,
      owner: ownerName(a.ownerId),
      openOpps: store.opportunities.filter((o) => o.accountId === a.id && o.status === 'Open').length,
    })),
    contacts: store.contacts
      .filter((c) => accountIds.has(c.accountId) || (filters.region === 'all' && filters.accountType === 'all'))
      .filter((c) => matchesSearch([c.name, c.email, c.id], filters.q))
      .map((c) => ({
        ...c,
        account: accountName(c.accountId),
      })),
    leads: leads.map((l) => ({ ...l, owner: ownerName(l.ownerId) })),
    opportunities: openOpps.map((o) => ({
      ...o,
      date: opportunityDate(store, o.id),
      account: accountName(o.accountId),
      owner: ownerName(o.ownerId),
    })),
    activities: store.activities
      .filter((a) => {
        if (!a.accountId) return true
        return matchesAccount(store.accounts.find((x) => x.id === a.accountId), filters)
      })
      .filter((a) => matchesStatus(a.status, filters.status))
      .filter((a) => matchesSearch([a.subject, a.id, a.type], filters.q))
      .filter((a) => inRange(a.dueAt, filters.range))
      .map((a) => ({
        ...a,
        date: a.dueAt || '',
        account: accountName(a.accountId),
        owner: ownerName(a.ownerId),
      })),
    campaigns,
    salesOrders: store.salesOrders
      .filter((so) => matchesAccount(store.accounts.find((a) => a.id === so.accountId), filters))
      .filter((so) => matchesStatus(so.status, filters.status))
      .filter((so) => matchesSearch([so.id, so.status], filters.q))
      .filter((so) => inRange(salesOrderDate(store, so.id), filters.range))
      .map((so) => ({
        ...so,
        date: salesOrderDate(store, so.id),
        account: accountName(so.accountId),
      })),
    stages,
  }
})
