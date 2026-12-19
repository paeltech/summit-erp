import type { EnquiryDto, PublicProductDto } from '@summit/contracts'

export type PublicApiNetworkEntry = {
  url: string
  host: string
  method: string
}

export const publicApiNetworkLog: PublicApiNetworkEntry[] = []

export function resetPublicApiNetworkLog() {
  publicApiNetworkLog.splice(0, publicApiNetworkLog.length)
}

export function getPublicApiBase() {
  const fromEnv = typeof process !== 'undefined' ? process.env.NUXT_PUBLIC_API_BASE : ''
  if (fromEnv) return fromEnv.replace(/\/$/, '')
  try {
    const config = useRuntimeConfig()
    return String(config.public.apiBase || 'http://127.0.0.1:8788').replace(/\/$/, '')
  } catch {
    return 'http://127.0.0.1:8788'
  }
}

async function publicFetch(path: string, init?: RequestInit) {
  const url = `${getPublicApiBase()}${path}`
  const parsed = new URL(url)
  publicApiNetworkLog.push({
    url,
    host: parsed.host,
    method: (init?.method || 'GET').toUpperCase(),
  })
  const response = await fetch(url, {
    ...init,
    headers: {
      accept: 'application/json',
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  return response
}

export async function listPublishedProducts(): Promise<PublicProductDto[]> {
  const response = await publicFetch('/v1/products')
  if (!response.ok) throw new Error('Unable to load published wines')
  const body = (await response.json()) as { products?: PublicProductDto[] }
  return Array.isArray(body.products) ? body.products : []
}

export async function getPublishedProduct(id: string): Promise<PublicProductDto> {
  const response = await publicFetch(`/v1/products/${encodeURIComponent(id)}`)
  if (response.status === 404) {
    throw Object.assign(new Error('Not found'), { statusCode: 404 })
  }
  if (!response.ok) throw new Error('Unable to load this wine')
  return (await response.json()) as PublicProductDto
}

export async function submitEnquiry(payload: EnquiryDto): Promise<{ id: string }> {
  const response = await publicFetch('/v1/enquiries', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error('Unable to send enquiry')
  return (await response.json()) as { id: string }
}
