import { z } from 'zod'

const productFieldsSchema = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  family: z.string().min(1),
  itemType: z.enum(['finished_good', 'raw_material', 'packaging']),
  uom: z.string().min(1).default('ea'),
  unitCost: z.coerce.number().nonnegative().optional(),
  fillMl: z.coerce.number().positive().optional(),
  bottlesPerCase: z.coerce.number().int().positive().optional(),
  barcode: z.string().optional(),
  brand: z.string().min(1).optional(),
  vintage: z.string().min(1).optional(),
  origin: z.string().min(1).optional(),
  abv: z.coerce.number().optional(),
  status: z.string().default('draft'),
})

export const productCreateSchema = productFieldsSchema.superRefine((value, ctx) => {
    if (value.abv !== undefined && (value.abv <= 0 || value.abv > 100)) {
      ctx.addIssue({
        code: 'custom',
        path: ['abv'],
        message: 'ABV must be greater than 0 and at most 100',
      })
    }
    if (!requiresWineAttrs(value)) return
    for (const key of ['brand', 'vintage', 'origin'] as const) {
      if (!value[key]) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `Wine finished goods require ${key}`,
        })
      }
    }
    if (value.abv === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['abv'],
        message: 'Wine finished goods require abv',
      })
    }
  })

export const productPatchSchema = productFieldsSchema.partial().superRefine((value, ctx) => {
  if (value.abv !== undefined && (value.abv <= 0 || value.abv > 100)) {
    ctx.addIssue({
      code: 'custom',
      path: ['abv'],
      message: 'ABV must be greater than 0 and at most 100',
    })
  }
})

export function requiresWineAttrs(product: {
  family?: string
  itemType?: string
  fillMl?: number
}) {
  return product.family === 'wine' && product.itemType === 'finished_good' && product.fillMl != null
}

export function isPublishEligible(product: { status?: string }) {
  return product.status === 'approved'
}

export function assertWineProductAttrs(product: {
  family?: string
  itemType?: string
  fillMl?: number
  brand?: string
  vintage?: string
  origin?: string
  abv?: number
  status?: string
}) {
  const parsed = productCreateSchema.safeParse({
    sku: 'validate',
    name: 'validate',
    uom: 'ea',
    family: product.family || 'wine',
    itemType: product.itemType || 'finished_good',
    fillMl: product.fillMl,
    brand: product.brand,
    vintage: product.vintage,
    origin: product.origin,
    abv: product.abv,
    status: product.status || 'draft',
  })
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || 'Invalid product'
    throw createError({ statusCode: 400, statusMessage: message })
  }
}
