import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { newId, postEvent } from '../../utils/posting'
import { z } from 'zod'

const schema = z.object({
  invoiceId: z.string(),
  amount: z.number().positive(),
  reference: z.string().optional(),
  idempotencyKey: z.string().min(1),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'finance.post')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const existing = store.idempotency[body.idempotencyKey]
  if (existing) {
    const invoice = store.invoices.find((i) => i.id === body.invoiceId)
    return { invoice, paymentId: existing, reused: true }
  }

  const invoice = store.invoices.find((i) => i.id === body.invoiceId)
  if (!invoice) throw createError({ statusCode: 404, statusMessage: 'Invoice not found' })

  const balance = invoice.amount - invoice.paid
  if (body.amount > balance) {
    throw createError({ statusCode: 400, statusMessage: 'Payment exceeds invoice balance' })
  }

  invoice.paid += body.amount
  invoice.status = invoice.paid >= invoice.amount ? 'Paid' : 'Partially paid'

  const paymentId = newId('PAY')
  store.idempotency[body.idempotencyKey] = paymentId

  postEvent(user, {
    type: 'PaymentPosted',
    sourceType: 'Invoice',
    sourceId: invoice.id,
    idempotencyKey: body.idempotencyKey,
    payload: { paymentId, amount: body.amount, reference: body.reference, balanceRemaining: invoice.amount - invoice.paid },
  })

  await persistStore()
  return { invoice, paymentId, reused: false }
})
