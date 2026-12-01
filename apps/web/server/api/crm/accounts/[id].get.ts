import { useStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'
import { assertCan } from '../../../domain/permissions'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.read')
  const id = getRouterParam(event, 'id')
  const store = useStore()

  const account = store.accounts.find((a) => a.id === id)
  if (!account) throw createError({ statusCode: 404, statusMessage: 'Account not found' })

  const owner = store.users.find((u) => u.id === account.ownerId)
  const productName = (pid: string) => store.products.find((p) => p.id === pid)?.name || pid

  return {
    account: { ...account, owner: owner?.name || account.ownerId },
    contacts: store.contacts.filter((c) => c.accountId === account.id),
    opportunities: store.opportunities.filter((o) => o.accountId === account.id),
    orders: store.salesOrders
      .filter((so) => so.accountId === account.id)
      .map((so) => ({
        ...so,
        lines: so.lines.map((l) => ({ ...l, product: productName(l.productId) })),
      })),
    invoices: store.invoices.filter((inv) => inv.accountId === account.id),
    activities: store.activities.filter((a) => a.accountId === account.id),
    shipments: store.shipments.filter((sh) => {
      const so = store.salesOrders.find((s) => s.id === sh.salesOrderId)
      return so?.accountId === account.id
    }),
  }
})