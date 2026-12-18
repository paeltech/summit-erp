import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

type R2BucketLike = {
  put: (key: string, value: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }) => Promise<unknown>
  get: (key: string) => Promise<{ arrayBuffer: () => Promise<ArrayBuffer>; httpMetadata?: { contentType?: string } } | null>
}

function localRoot() {
  return resolve(process.cwd(), '.data/cms-media')
}

export function cmsMediaUrl(key: string) {
  const base = process.env.R2_PUBLIC_BASE_URL
  if (base) return `${base.replace(/\/$/, '')}/${key}`
  return `/api/cms/media/${encodeURIComponent(key)}`
}

function r2FromEvent(event?: { context?: { cloudflare?: { env?: Record<string, unknown> } } }) {
  const binding = event?.context?.cloudflare?.env?.CMS_MEDIA
  if (binding && typeof binding === 'object' && 'put' in binding) return binding as R2BucketLike
  return null
}

export async function putCmsObject(
  key: string,
  bytes: Uint8Array,
  contentType: string,
  event?: { context?: { cloudflare?: { env?: Record<string, unknown> } } },
) {
  const bucket = r2FromEvent(event)
  if (bucket) {
    await bucket.put(key, bytes, { httpMetadata: { contentType } })
    return cmsMediaUrl(key)
  }
  const path = resolve(localRoot(), key)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, bytes)
  return cmsMediaUrl(key)
}

export async function getCmsObject(
  key: string,
  event?: { context?: { cloudflare?: { env?: Record<string, unknown> } } },
) {
  const bucket = r2FromEvent(event)
  if (bucket) {
    const object = await bucket.get(key)
    if (!object) return null
    return {
      bytes: new Uint8Array(await object.arrayBuffer()),
      contentType: object.httpMetadata?.contentType || 'application/octet-stream',
    }
  }
  try {
    const bytes = await readFile(resolve(localRoot(), key))
    return { bytes: new Uint8Array(bytes), contentType: 'application/octet-stream' }
  } catch {
    return null
  }
}
