import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getPublicApiBase,
  getPublishedProduct,
  listPublishedProducts,
  publicApiNetworkLog,
  resetPublicApiNetworkLog,
  submitEnquiry,
} from '../app/utils/public-api'

const published = {
  id: 'p-red',
  sku: 'SW-RED-750',
  name: 'Summit Reserve Wine – Red Blend',
  brand: 'Summit Reserve Wine',
  vintage: '2024',
  origin: 'Tanzania',
  bottleSizeMl: 750,
  abv: 13.5,
  marketingDescription: 'Estate red blend',
  tastingNotes: 'Black cherry',
  foodPairing: 'Grilled beef',
  servingRecommendations: 'Serve at 16C',
  seo: { title: 'Summit Red', description: 'Reserve red blend' },
  photography: [{ url: 'https://media.summit.local/red.jpg', alt: 'Red Blend bottle' }],
  publishedAt: '2026-12-19T00:00:00.000Z',
  publishVersion: 3,
}

afterEach(() => {
  resetPublicApiNetworkLog()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('website public API client', () => {
  it('reads NUXT_PUBLIC_API_BASE and calls only /v1/products and /v1/enquiries', async () => {
    vi.stubEnv('NUXT_PUBLIC_API_BASE', 'http://127.0.0.1:8788')
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === 'http://127.0.0.1:8788/v1/products') {
        return Response.json({ products: [published] })
      }
      if (url === 'http://127.0.0.1:8788/v1/products/p-red') {
        return Response.json(published)
      }
      if (url === 'http://127.0.0.1:8788/v1/enquiries' && init?.method === 'POST') {
        return Response.json({ id: 'enq-1' }, { status: 201 })
      }
      return new Response('unexpected', { status: 500 })
    })
    vi.stubGlobal('fetch', fetchMock)

    expect(getPublicApiBase()).toBe('http://127.0.0.1:8788')
    await expect(listPublishedProducts()).resolves.toEqual([published])
    await expect(getPublishedProduct('p-red')).resolves.toMatchObject({ id: 'p-red', brand: 'Summit Reserve Wine' })
    await expect(
      submitEnquiry({
        name: 'Asha Mrema',
        email: 'asha@example.com',
        message: 'Wholesale availability for Red Blend',
        company: 'Mrema Hotels',
      }),
    ).resolves.toEqual({ id: 'enq-1' })

    const urls = fetchMock.mock.calls.map((call) => String(call[0]))
    expect(urls).toEqual([
      'http://127.0.0.1:8788/v1/products',
      'http://127.0.0.1:8788/v1/products/p-red',
      'http://127.0.0.1:8788/v1/enquiries',
    ])
    expect(urls.join(' ')).not.toMatch(/\/api\/products|8787|erp\.summitwine/)
    expect(publicApiNetworkLog.map((entry) => entry.url)).toEqual(urls)
    expect(publicApiNetworkLog.every((entry) => entry.host === '127.0.0.1:8788')).toBe(true)
  })

  it('does not call the admin Worker', async () => {
    vi.stubEnv('NUXT_PUBLIC_API_BASE', 'http://127.0.0.1:8788')
    const fetchMock = vi.fn(async () => Response.json({ products: [] }))
    vi.stubGlobal('fetch', fetchMock)
    await listPublishedProducts()
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(':8788/v1/products')
    expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain('/api/')
  })
})
