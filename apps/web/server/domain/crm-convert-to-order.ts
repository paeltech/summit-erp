import { can } from './permissions'
import type { Account, ErpStore, Opportunity, SalesOrder, User } from './types'
import { newId, postEvent } from '../utils/posting'

export const CONVERT_CREDIT_RULE = {
  accountMustBeActive: true,
  creditLimitMustCoverOrder: true,
  overridePermission: 'admin.*',
} as const

export type ConvertLine = {
  productId: string
  cases: number
  unitPrice: number
}

export class ConvertToOrderError extends Error {
  statusCode: number
  errors: string[]

  constructor(statusCode: number, errors: string[]) {
    super(errors.join('; '))
    this.statusCode = statusCode
    this.errors = errors
  }
}

export function orderAmount(lines: ConvertLine[]) {
  return lines.reduce((sum, line) => sum + Number(line.cases || 0) * Number(line.unitPrice || 0), 0)
}

export function convertValidationErrors(
  store: ErpStore,
  actor: User,
  input: { opportunityId: string; lines?: ConvertLine[]; creditOverride?: boolean },
) {
  const errors: string[] = []
  const opportunity = store.opportunities.find((row) => row.id === input.opportunityId)
  if (!opportunity) {
    errors.push('Opportunity not found')
    return { errors, opportunity: undefined, account: undefined }
  }
  if (opportunity.status !== 'Won') errors.push('Opportunity must be Won before convert to order')
  if (!opportunity.accountId) errors.push('Account is required')
  const account = opportunity.accountId
    ? store.accounts.find((row) => row.id === opportunity.accountId)
    : undefined
  if (opportunity.accountId && !account) errors.push('Account is required')

  const lines = input.lines || []
  if (!lines.length) errors.push('At least one product line is required')
  for (const line of lines) {
    if (!line.productId) errors.push('Each line needs a product')
    if (!(Number(line.cases) > 0)) errors.push('Quantity must be positive')
    if (line.productId && !store.products.find((product) => product.id === line.productId)) {
      errors.push(`Unknown product ${line.productId}`)
    }
  }

  if (account && CONVERT_CREDIT_RULE.accountMustBeActive && account.status !== 'Active') {
    errors.push('Account must be Active')
  }

  const amount = orderAmount(lines)
  const overrideAllowed =
    Boolean(input.creditOverride) && can(actor.role, CONVERT_CREDIT_RULE.overridePermission)
  if (
    account &&
    CONVERT_CREDIT_RULE.creditLimitMustCoverOrder &&
    lines.length &&
    amount > account.creditLimit &&
    !overrideAllowed
  ) {
    errors.push('Order amount exceeds account creditLimit')
  }

  return { errors, opportunity, account }
}

export function convertOpportunityToOrder(
  store: ErpStore,
  actor: User,
  input: { opportunityId: string; lines: ConvertLine[]; creditOverride?: boolean },
) {
  const opportunity = store.opportunities.find((row) => row.id === input.opportunityId) as
    | (Opportunity & { convertedSalesOrderId?: string })
    | undefined
  if (opportunity?.convertedSalesOrderId) {
    throw new ConvertToOrderError(409, ['Opportunity already converted to a sales order'])
  }

  const { errors, account } = convertValidationErrors(store, actor, input)
  if (errors.length || !opportunity || !account) {
    throw new ConvertToOrderError(400, errors.length ? errors : ['Convert to order is invalid'])
  }

  const salesOrder: SalesOrder = {
    id: newId('SO'),
    accountId: account.id,
    opportunityId: opportunity.id,
    status: 'Draft',
    lines: input.lines.map((line) => ({
      productId: line.productId,
      cases: Number(line.cases),
      unitPrice: Number(line.unitPrice),
    })),
  }
  store.salesOrders.push(salesOrder)
  opportunity.convertedSalesOrderId = salesOrder.id

  postEvent(actor, {
    type: 'OpportunityConvertedToOrder',
    sourceType: 'Opportunity',
    sourceId: opportunity.id,
    payload: { salesOrderId: salesOrder.id, accountId: account.id, amount: orderAmount(input.lines) },
  })

  return { salesOrder, opportunity, account: account as Account }
}
