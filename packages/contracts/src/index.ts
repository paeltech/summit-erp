import { z } from 'zod'

/** Allowlist from API_DOCUMENTATION §3.1 GET /v1/products */
export const PUBLIC_PRODUCT_DTO_KEYS = [
  'id',
  'sku',
  'name',
  'brand',
  'vintage',
  'origin',
  'bottleSizeMl',
  'abv',
  'marketingDescription',
  'tastingNotes',
  'foodPairing',
  'servingRecommendations',
  'seo',
  'photography',
  'publishedAt',
  'publishVersion',
] as const

export const publicProductDtoSchema = z
  .object({
    id: z.string().min(1),
    sku: z.string().min(1),
    name: z.string().min(1),
    brand: z.string().min(1),
    vintage: z.string().min(1),
    origin: z.string().min(1),
    bottleSizeMl: z.number().positive(),
    abv: z.number().gt(0).lte(100),
    marketingDescription: z.string(),
    tastingNotes: z.string(),
    foodPairing: z.string(),
    servingRecommendations: z.string(),
    seo: z.object({
      title: z.string(),
      description: z.string(),
    }),
    photography: z.array(
      z.object({
        url: z.string().url(),
        alt: z.string(),
      }),
    ),
    publishedAt: z.string().min(1),
    publishVersion: z.number().int().nonnegative(),
  })
  .strict()

export const enquiryDtoSchema = z
  .object({
    name: z.string().min(1),
    email: z.email(),
    message: z.string().min(1),
    company: z.string().optional(),
  })
  .strict()

export type PublicProductDto = z.infer<typeof publicProductDtoSchema>
export type EnquiryDto = z.infer<typeof enquiryDtoSchema>
