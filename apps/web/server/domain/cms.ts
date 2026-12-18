import { persistStore, useStore } from './store'
import { isDemoMode } from '../utils/db'
import { postEvent } from '../utils/posting'
import type { Product, User } from './types'
import {
  loadCmsFromDb,
  saveCmsToDb,
  type CmsMediaRow,
  type CmsPublishStateRow,
  type CmsSnapshotRow,
} from '../db/cms-repository'

export type CmsContent = {
  marketingDescription: string
  tastingNotes: string
  foodPairing: string
  servingRecommendations: string
  seoTitle: string
  seoDescription: string
}

export type CmsMedia = CmsMediaRow

export type CmsSnapshotPayload = {
  productId: string
  sku: string
  name: string
  brand?: string
  vintage?: string
  origin?: string
  fillMl?: number
  abv?: number
  marketingDescription: string
  tastingNotes: string
  foodPairing: string
  servingRecommendations: string
  seoTitle: string
  seoDescription: string
  media: Array<{ url: string; alt: string; sortOrder: number }>
}

export type CmsSnapshot = CmsSnapshotRow

type CmsState = {
  content: Record<string, CmsContent & { productId: string; updatedBy: string }>
  media: CmsMedia[]
  publish: Record<string, CmsPublishStateRow>
  snapshots: Record<string, CmsSnapshot>
}

const g = globalThis as typeof globalThis & {
  __summitCms?: CmsState
  __summitCmsLoad?: Promise<CmsState>
}

const LOCKED_KEYS = ['sku', 'name', 'brand', 'vintage', 'origin', 'abv', 'fillMl', 'unitCost', 'status']

function cmsError(statusCode: number, statusMessage: string): never {
  const ce = (globalThis as { createError?: (input: { statusCode: number; statusMessage: string }) => Error }).createError
  if (typeof ce === 'function') throw ce({ statusCode, statusMessage })
  throw Object.assign(new Error(statusMessage), { statusCode, statusMessage })
}

function emptyContent(productId: string): CmsContent & { productId: string; updatedBy: string } {
  return {
    productId,
    marketingDescription: '',
    tastingNotes: '',
    foodPairing: '',
    servingRecommendations: '',
    seoTitle: '',
    seoDescription: '',
    updatedBy: '',
  }
}

function emptyState(): CmsState {
  return { content: {}, media: [], publish: {}, snapshots: {} }
}

export function resetCmsState() {
  g.__summitCms = emptyState()
  g.__summitCmsLoad = undefined
}

export function approvedMediaForSnapshot(media: CmsMedia[]) {
  return media
    .filter((row) => row.approved)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((row) => ({ url: row.url, alt: row.alt, sortOrder: row.sortOrder }))
}

export function buildCmsSnapshotPayload(
  product: Product,
  content: CmsContent,
  media: CmsMedia[],
): CmsSnapshotPayload {
  return {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    brand: product.brand,
    vintage: product.vintage,
    origin: product.origin,
    fillMl: product.fillMl,
    abv: product.abv,
    marketingDescription: content.marketingDescription,
    tastingNotes: content.tastingNotes,
    foodPairing: content.foodPairing,
    servingRecommendations: content.servingRecommendations,
    seoTitle: content.seoTitle,
    seoDescription: content.seoDescription,
    media: approvedMediaForSnapshot(media),
  }
}

export function assertCmsContentWrite(body: Record<string, unknown>) {
  const locked = LOCKED_KEYS.filter((key) => key in body)
  if (locked.length) {
    cmsError(400, `CMS cannot write locked ERP fields: ${locked.join(', ')}`)
  }
}

async function ensureCmsState(): Promise<CmsState> {
  if (g.__summitCms) return g.__summitCms
  if (isDemoMode()) {
    g.__summitCms = emptyState()
    return g.__summitCms
  }
  if (!g.__summitCmsLoad) {
    g.__summitCmsLoad = loadCmsFromDb().then((loaded) => {
      g.__summitCms = loaded
      return loaded
    }).finally(() => {
      g.__summitCmsLoad = undefined
    })
  }
  return g.__summitCmsLoad
}

async function persistCms() {
  const state = await ensureCmsState()
  if (isDemoMode()) return
  await saveCmsToDb(state)
}

function productOrThrow(productId: string) {
  const product = useStore().products.find((row) => row.id === productId)
  if (!product) cmsError(404, 'Product not found')
  return product
}

export async function getCmsWorkbench(productId: string) {
  const product = productOrThrow(productId)
  const state = await ensureCmsState()
  const { unitCost: _unitCost, ...erp } = product
  return {
    erp: {
      id: product.id,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      vintage: product.vintage,
      origin: product.origin,
      abv: product.abv,
      fillMl: product.fillMl,
      status: product.status,
      family: product.family,
      itemType: product.itemType,
    },
    content: state.content[productId] ?? emptyContent(productId),
    media: state.media.filter((row) => row.productId === productId),
    publish: state.publish[productId] ?? {
      productId,
      status: 'draft',
      publishVersion: 0,
      snapshotId: null,
      publishedAt: null,
      publishedBy: null,
    },
    lockedErp: erp,
  }
}

export async function listCmsProducts() {
  const store = useStore()
  const state = await ensureCmsState()
  return store.products
    .filter((product) => product.itemType === 'finished_good')
    .map((product) => ({
      id: product.id,
      sku: product.sku,
      name: product.name,
      status: product.status,
      brand: product.brand,
      vintage: product.vintage,
      publishStatus: state.publish[product.id]?.status ?? 'draft',
      publishVersion: state.publish[product.id]?.publishVersion ?? 0,
    }))
}

export function updateCmsContent(productId: string, patch: Partial<CmsContent>, actorId: string) {
  productOrThrow(productId)
  const state = g.__summitCms ?? emptyState()
  g.__summitCms = state
  const current = state.content[productId] ?? emptyContent(productId)
  state.content[productId] = {
    ...current,
    ...patch,
    productId,
    updatedBy: actorId,
  }
  return state.content[productId]
}

export async function saveCmsContent(productId: string, patch: Partial<CmsContent>, actorId: string) {
  await ensureCmsState()
  const content = updateCmsContent(productId, patch, actorId)
  await persistCms()
  return content
}

export async function addCmsMedia(row: CmsMedia) {
  const state = await ensureCmsState()
  state.media = state.media.filter((item) => item.id !== row.id)
  state.media.push(row)
  await persistCms()
  return row
}

export async function previewCmsProduct(productId: string) {
  const product = productOrThrow(productId)
  const state = await ensureCmsState()
  const content = state.content[productId] ?? emptyContent(productId)
  const media = state.media.filter((row) => row.productId === productId)
  return {
    productId,
    publishVersion: state.publish[productId]?.publishVersion ?? 0,
    payload: buildCmsSnapshotPayload(product, content, media),
  }
}

export async function getPublishedSnapshot(productId: string, publishedOnly = false) {
  const state = await ensureCmsState()
  const current = state.publish[productId]
  if (!current?.snapshotId) return null
  const snapshot = state.snapshots[current.snapshotId] ?? null
  if (!snapshot) return null
  if (publishedOnly && snapshot.status !== 'published') return null
  return snapshot
}

export async function publishCmsProduct(productId: string, actor: User) {
  const product = productOrThrow(productId)
  if (product.status !== 'approved') {
    cmsError(400, 'Only approved products can be published')
  }
  const state = await ensureCmsState()
  const content = state.content[productId] ?? emptyContent(productId)
  const media = state.media.filter((row) => row.productId === productId)
  const publishVersion = (state.publish[productId]?.publishVersion ?? 0) + 1
  const snapshot: CmsSnapshot = {
    id: `snap-${productId}-${publishVersion}`,
    productId,
    publishVersion,
    payload: buildCmsSnapshotPayload(product, content, media),
    publishedAt: new Date().toISOString(),
    publishedBy: actor.id,
    status: 'published',
  }
  state.snapshots[snapshot.id] = snapshot
  state.publish[productId] = {
    productId,
    status: 'published',
    publishedAt: snapshot.publishedAt,
    publishedBy: actor.id,
    publishVersion,
    snapshotId: snapshot.id,
  }
  postEvent(actor, {
    type: 'cms.publish',
    sourceType: 'cms_product',
    sourceId: productId,
    payload: { publishVersion, snapshotId: snapshot.id },
  })
  await persistCms()
  await persistStore()
  return snapshot
}

export async function unpublishCmsProduct(productId: string, actor: User) {
  productOrThrow(productId)
  const state = await ensureCmsState()
  const current = state.publish[productId]
  if (!current?.snapshotId || !state.snapshots[current.snapshotId]) {
    cmsError(404, 'No published snapshot')
  }
  const snapshot = state.snapshots[current.snapshotId]!
  snapshot.status = 'unpublished'
  current.status = 'unpublished'
  postEvent(actor, {
    type: 'cms.unpublish',
    sourceType: 'cms_product',
    sourceId: productId,
    payload: { publishVersion: current.publishVersion, snapshotId: snapshot.id },
  })
  await persistCms()
  await persistStore()
  return snapshot
}
