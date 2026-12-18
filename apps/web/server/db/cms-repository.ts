import { getDb, isDemoMode } from '../utils/db'
import * as schema from './schema/index'

export type CmsMediaRow = {
  id: string
  productId: string
  r2Key: string
  url: string
  alt: string
  sortOrder: number
  approved: boolean
}

export type CmsPublishStateRow = {
  productId: string
  status: string
  publishedAt: string | null
  publishedBy: string | null
  publishVersion: number
  snapshotId: string | null
}

export type CmsSnapshotRow = {
  id: string
  productId: string
  publishVersion: number
  payload: Record<string, unknown>
  publishedAt: string
  publishedBy: string
  status: string
}

export type CmsDbState = {
  content: Record<string, {
    productId: string
    marketingDescription: string
    tastingNotes: string
    foodPairing: string
    servingRecommendations: string
    seoTitle: string
    seoDescription: string
    updatedBy: string
  }>
  media: CmsMediaRow[]
  publish: Record<string, CmsPublishStateRow>
  snapshots: Record<string, CmsSnapshotRow>
}

export async function loadCmsFromDb(): Promise<CmsDbState> {
  if (isDemoMode()) {
    return { content: {}, media: [], publish: {}, snapshots: {} }
  }
  const db = getDb()
  const [contentRows, mediaRows, publishRows, snapshotRows] = await Promise.all([
    db.select().from(schema.cmsProductContent),
    db.select().from(schema.cmsProductMedia),
    db.select().from(schema.cmsPublishState),
    db.select().from(schema.cmsPublishedSnapshots),
  ])

  const content: CmsDbState['content'] = {}
  for (const row of contentRows) {
    content[row.productId] = {
      productId: row.productId,
      marketingDescription: row.marketingDescription,
      tastingNotes: row.tastingNotes,
      foodPairing: row.foodPairing,
      servingRecommendations: row.servingRecommendations,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      updatedBy: row.updatedBy,
    }
  }

  const publish: CmsDbState['publish'] = {}
  for (const row of publishRows) {
    publish[row.productId] = {
      productId: row.productId,
      status: row.status,
      publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      publishedBy: row.publishedBy,
      publishVersion: row.publishVersion,
      snapshotId: row.snapshotId,
    }
  }

  const snapshots: CmsDbState['snapshots'] = {}
  for (const row of snapshotRows) {
    snapshots[row.id] = {
      id: row.id,
      productId: row.productId,
      publishVersion: row.publishVersion,
      payload: (row.payload || {}) as Record<string, unknown>,
      publishedAt: row.publishedAt.toISOString(),
      publishedBy: row.publishedBy,
      status: row.status,
    }
  }

  return {
    content,
    media: mediaRows.map((row) => ({
      id: row.id,
      productId: row.productId,
      r2Key: row.r2Key,
      url: row.url,
      alt: row.alt,
      sortOrder: row.sortOrder,
      approved: row.approved,
    })),
    publish,
    snapshots,
  }
}

export async function saveCmsToDb(state: CmsDbState) {
  const db = getDb()
  await db.transaction(async (tx) => {
    await tx.delete(schema.cmsProductContent)
    const contentRows = Object.values(state.content)
    if (contentRows.length) {
      await tx.insert(schema.cmsProductContent).values(
        contentRows.map((row) => ({
          id: `cms-${row.productId}`,
          productId: row.productId,
          marketingDescription: row.marketingDescription,
          tastingNotes: row.tastingNotes,
          foodPairing: row.foodPairing,
          servingRecommendations: row.servingRecommendations,
          seoTitle: row.seoTitle,
          seoDescription: row.seoDescription,
          updatedAt: new Date(),
          updatedBy: row.updatedBy,
        })),
      )
    }

    await tx.delete(schema.cmsProductMedia)
    if (state.media.length) {
      await tx.insert(schema.cmsProductMedia).values(state.media)
    }

    await tx.delete(schema.cmsPublishState)
    const publishRows = Object.values(state.publish)
    if (publishRows.length) {
      await tx.insert(schema.cmsPublishState).values(
        publishRows.map((row) => ({
          productId: row.productId,
          status: row.status,
          publishedAt: row.publishedAt ? new Date(row.publishedAt) : null,
          publishedBy: row.publishedBy,
          publishVersion: row.publishVersion,
          snapshotId: row.snapshotId,
        })),
      )
    }

    await tx.delete(schema.cmsPublishedSnapshots)
    const snapshotRows = Object.values(state.snapshots)
    if (snapshotRows.length) {
      await tx.insert(schema.cmsPublishedSnapshots).values(
        snapshotRows.map((row) => ({
          id: row.id,
          productId: row.productId,
          publishVersion: row.publishVersion,
          payload: row.payload,
          publishedAt: new Date(row.publishedAt),
          publishedBy: row.publishedBy,
          status: row.status,
        })),
      )
    }
  })
}
