import { useStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'
import { assertCan } from '../../../domain/permissions'
import { invoiceDate, opportunityDate, salesOrderDate } from '../../../domain/dates'
import { inRange, parseDashboardFilters } from '../../../domain/filters'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.read')
  const id = getRouterParam(event, 'id')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)

  const account = store.accounts.find((a) => a.id === id)
  if (!account) throw createError({ statusCode: 404, statusMessage: 'Account not found' })

  const owner = store.users.find((u) => u.id === account.ownerId)
  const productName = (pid: string) => store.products.find((p) => p.id === pid)?.name || pid

  return {
    account: { ...account, owner: owner?.name || account.ownerId },
    contacts: store.contacts.filter((c) => c.accountId === account.id),
    opportunities: store.opportunities
      .filter((o) => o.accountId === account.id)
      .filter((o) => inRange(opportunityDate(store, o.id), filters.range))
      .map((o) => ({ ...o, date: opportunityDate(store, o.id) })),
    orders: store.salesOrders
      .filter((so) => so.accountId === account.id)
      .filter((so) => inRange(salesOrderDate(store, so.id), filters.range))
      .map((so) => ({
        ...so,
        date: salesOrderDate(store, so.id),
        lines: so.lines.map((l) => ({ ...l, product: productName(l.productId) })),
      })),
    invoices: store.invoices
      .filter((inv) => inv.accountId === account.id)
      .filter((inv) => inRange(invoiceDate(store, inv.id), filters.range))
      .map((inv) => ({ ...inv, date: invoiceDate(store, inv.id) })),
    activities: store.activities
      .filter((a) => a.accountId === account.id)
      .filter((a) => inRange(a.dueAt, filters.range)),
    shipments: store.shipments.filter((sh) => {
      const so = store.salesOrders.find((s) => s.id === sh.salesOrderId)
      return so?.accountId === account.id
    }),
  }
})