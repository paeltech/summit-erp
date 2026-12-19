import { z } from 'zod'
import {
  ConvertToOrderError,
  convertOpportunityToOrder,
} from '../../../../domain/crm-convert-to-order'
import { withStoreMutation } from '../../../../domain/store'
import { assertCan } from '../../../../domain/permissions'
import { requireUser } from '../../../../utils/session'

const schema = z.object({
  lines: z
    .array(
      z.object({
        productId: z.string().min(1),
        cases: z.number(),
        unitPrice: z.number().nonnegative().default(48000),
      }),
    )
    .default([]),
  creditOverride: z.boolean().optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'crm.write')
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Opportunity id is required' })

  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Validation failed',
      data: { errors: parsed.error.issues.map((issue) => issue.message) },
    })
  }

  try {
    return await withStoreMutation((store) =>
      convertOpportunityToOrder(store, user, {
        opportunityId: id,
        lines: parsed.data.lines.map((line) => ({
          productId: line.productId,
          cases: line.cases,
          unitPrice: line.unitPrice,
        })),
        creditOverride: parsed.data.creditOverride,
      }),
    )
  } catch (error) {
    if (error instanceof ConvertToOrderError) {
      throw createError({
        statusCode: error.statusCode,
        statusMessage: error.message,
        data: { errors: error.errors },
      })
    }
    throw error
  }
})
