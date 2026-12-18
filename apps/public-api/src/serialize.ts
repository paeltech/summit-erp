import { publicProductDtoSchema, type PublicProductDto } from '@summit/contracts'

export type SnapshotRow = {
  id: string
  productId: string
  publishVersion: number
  publishedAt: string
  status: string
  payload: Record<string, unknown>
}

function asString(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function asNumber(value: unknown) {
  return typeof value === 'number' ? value : Number(value)
}

function absoluteUrl(url: string, mediaBase: string) {
  if (/^https?:\/\//i.test(url)) return url
  const base = mediaBase.replace(/\/$/, '')
  return `${base}${url.startsWith('/') ? url : `/${url}`}`
}

export function serializePublishedSnapshot(
  snapshot: SnapshotRow,
  mediaBase = 'https://www.summitwine.com',
): PublicProductDto {
  const payload = snapshot.payload || {}
  const media = Array.isArray(payload.media) ? payload.media : []
  const dto = {
    id: snapshot.productId,
    sku: asString(payload.sku),
    name: asString(payload.name),
    brand: asString(payload.brand),
    vintage: asString(payload.vintage),
    origin: asString(payload.origin),
    bottleSizeMl: asNumber(payload.bottleSizeMl ?? payload.fillMl),
    abv: asNumber(payload.abv),
    marketingDescription: asString(payload.marketingDescription),
    tastingNotes: asString(payload.tastingNotes),
    foodPairing: asString(payload.foodPairing),
    servingRecommendations: asString(payload.servingRecommendations),
    seo: {
      title: asString(payload.seoTitle ?? (payload.seo as { title?: string } | undefined)?.title),
      description: asString(payload.seoDescription ?? (payload.seo as { description?: string } | undefined)?.description),
    },
    photography: media
      .map((item) => {
        const row = item as { url?: string; alt?: string }
        return {
          url: absoluteUrl(asString(row.url), mediaBase),
          alt: asString(row.alt),
        }
      })
      .filter((item) => item.url),
    publishedAt: snapshot.publishedAt,
    publishVersion: snapshot.publishVersion,
  }
  return publicProductDtoSchema.parse(dto)
}
