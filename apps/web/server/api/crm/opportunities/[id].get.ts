import { convertValidationErrors } from '../../../domain/crm-convert-to-order'
import { useStore } from '../../../domain/store'
import { assertCan } from '../../../domain/permissions'
import { requireUser } from '../../../utils/session'
import { salesOrderDate } from '../../../domain/dates'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.read')
  const id = getRouterParam(event, 'id')
  const store = useStore()
  const opportunity = store.opportunities.find((row) => row.id === id)
  if (!opportunity) throw createError({ statusCode: 404, statusMessage: 'Opportunity not found' })

  const account = opportunity.accountId
    ? store.accounts.find((row) => row.id === opportunity.accountId)
    : undefined
  const { errors } = convertValidationErrors(store, user, {
    opportunityId: opportunity.id,
    lines: [{ productId: 'p-red', cases: 1, unitPrice: 0 }],
  })
  const reasons = errors.filter((error) => !/product|qty|quantity|unknown/i.test(error))
  if (opportunity.status !== 'Won' && !reasons.some((reason) => /Won/i.test(reason))) {
    reasons.unshift('Opportunity must be Won before convert to order')
  }

  return {
    opportunity: {
      ...opportunity,
      account: account?.name || '—',
    },
    account: account || null,
    convert: {
      allowed: reasons.length === 0 && opportunity.status === 'Won' && Boolean(account),
      reasons,
      creditRule: 'Account must be Active and creditLimit must cover the order unless admin override',
    },
    salesOrders: store.salesOrders
      .filter((row) => row.opportunityId === opportunity.id)
      .map((row) => ({ ...row, date: salesOrderDate(store, row.id) })),
    salesOrderCount: store.salesOrders.length,
    products: store.products
      .filter((product) => product.itemType === 'finished_good' || product.family === 'wine')
      .map((product) => ({ id: product.id, name: product.name, sku: product.sku })),
  }
})
