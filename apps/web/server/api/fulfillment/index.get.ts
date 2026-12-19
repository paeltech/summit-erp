import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { fulfillmentMix } from '../../domain/charts'
import {
  facilityInScope,
  matchesAccount,
  matchesSearch,
  matchesStatus,
  inRange,
  parseDashboardFilters,
} from '../../domain/filters'
import { salesOrderDate, shipmentDate } from '../../domain/dates'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.read')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const accountName = (id: string) => store.accounts.find((a) => a.id === id)?.name || id

  if (!facilityInScope(store, filters.facilityId)) {
    return { filters, kpis: [], statusChart: [], salesOrders: [], shipments: [], availableLots: [] }
  }

  const salesOrders = store.salesOrders
    .filter((so) => matchesAccount(store.accounts.find((a) => a.id === so.accountId), filters))
    .filter((so) => matchesStatus(so.status, filters.status))
    .filter((so) => matchesSearch([so.id, so.status, accountName(so.accountId)], filters.q))
    .filter((so) => inRange(salesOrderDate(store, so.id), filters.range))

  const orderIds = new Set(salesOrders.map((s) => s.id))
  const shipments = store.shipments
    .filter((sh) => orderIds.has(sh.salesOrderId) || (filters.region === 'all' && filters.accountType === 'all'))
    .filter((sh) => matchesStatus(sh.status, filters.status))
    .filter((sh) => matchesSearch([sh.id, sh.status], filters.q))
    .filter((sh) => inRange(shipmentDate(store, sh.id), filters.range))

  const availableLots = store.finishedLots.filter(
    (l) => l.qcStatus === 'Released' && l.quantities.available > 0,
  )
  const scoped = { ...store, salesOrders, shipments }

  return {
    filters,
    kpis: [
      {
        label: 'Orders to fulfill',
        value: salesOrders.filter((so) => ['Approved', 'Reserved', 'Picked'].includes(so.status)).length,
        href: '/sell-and-settle/crm/orders',
      },
      {
        label: 'Available finished lots',
        value: availableLots.length,
        href: '/sell-and-settle/fulfillment/pick',
      },
      {
        label: 'In transit',
        value: shipments.filter((s) => s.status === 'In transit').length,
        href: '/sell-and-settle/fulfillment/dispatch',
      },
      {
        label: 'Delivered',
        value: shipments.filter((s) => s.status === 'Delivered').length,
        href: '/sell-and-settle/fulfillment',
      },
    ],
    statusChart: fulfillmentMix(scoped),
    salesOrders: salesOrders.map((so) => ({
      ...so,
      date: salesOrderDate(store, so.id),
      account: accountName(so.accountId),
    })),
    shipments: shipments.map((sh) => ({
      ...sh,
      date: shipmentDate(store, sh.id),
      account: accountName(store.salesOrders.find((s) => s.id === sh.salesOrderId)?.accountId || ''),
    })),
    availableLots,
  }
})
