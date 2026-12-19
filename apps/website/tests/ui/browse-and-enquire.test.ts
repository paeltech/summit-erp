import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ListingPage from '../../app/pages/index.vue'
import DetailPage from '../../app/pages/products/[id].vue'
import EnquirePage from '../../app/pages/enquire.vue'
import { publishedRed } from './helpers'

const { listPublishedProducts, getPublishedProduct, submitEnquiry, networkLog } = vi.hoisted(() => ({
  listPublishedProducts: vi.fn(),
  getPublishedProduct: vi.fn(),
  submitEnquiry: vi.fn(),
  networkLog: [] as Array<{ url: string; host: string }>,
}))

mockNuxtImport('listPublishedProducts', () => listPublishedProducts)
mockNuxtImport('getPublishedProduct', () => getPublishedProduct)
mockNuxtImport('submitEnquiry', () => submitEnquiry)
mockNuxtImport('useRoute', () => () => ({
  params: { id: 'p-red' },
  path: '/products/p-red',
  query: {},
  fullPath: '/products/p-red',
}))

beforeEach(() => {
  networkLog.splice(0, networkLog.length)
  listPublishedProducts.mockReset()
  getPublishedProduct.mockReset()
  submitEnquiry.mockReset()
  listPublishedProducts.mockImplementation(async () => {
    networkLog.push({ url: 'http://127.0.0.1:8788/v1/products', host: '127.0.0.1:8788' })
    return [publishedRed]
  })
  getPublishedProduct.mockImplementation(async (id: string) => {
    networkLog.push({ url: `http://127.0.0.1:8788/v1/products/${id}`, host: '127.0.0.1:8788' })
    if (id !== 'p-red') throw Object.assign(new Error('Not found'), { statusCode: 404 })
    return publishedRed
  })
  submitEnquiry.mockImplementation(async () => {
    networkLog.push({ url: 'http://127.0.0.1:8788/v1/enquiries', host: '127.0.0.1:8788' })
    return { id: 'enq-website-1' }
  })
})

function assertTrustBoundary(html: string) {
  expect(html).not.toMatch(/unitCost|physical|recipe|bom|stock/i)
  expect(html).not.toMatch(/better-auth|admin cookie|summit.?erp.?session/i)
  expect(JSON.stringify(networkLog)).not.toMatch(/unitCost|\/api\/products|:8787/)
  expect(networkLog.every((entry) => entry.host === '127.0.0.1:8788')).toBe(true)
}

describe('public website browse and enquire', () => {
  it('lists the published wine and hides unpublished p-noir', async () => {
    const wrapper = await mountSuspended(ListingPage)
    await flushPromises()
    const html = wrapper.html()
    expect(html).toContain('Summit Reserve Wine')
    expect(html).toContain('2024')
    expect(html).toContain('Tanzania')
    expect(html).toContain('13.5')
    expect(html).toContain('https://media.summit.local/red.jpg')
    expect(html).not.toContain('p-noir')
    expect(html).not.toContain('Summit Noir')
    expect(listPublishedProducts).toHaveBeenCalled()
    assertTrustBoundary(html)
  })

  it('opens product detail from the public snapshot', async () => {
    const wrapper = await mountSuspended(DetailPage)
    await flushPromises()
    const html = wrapper.html()
    expect(getPublishedProduct).toHaveBeenCalledWith('p-red')
    expect(html).toContain('Red Blend')
    expect(html).toContain('Summit Reserve Wine')
    expect(html).toContain('Tanzania')
    expect(html).toContain('13.5')
    expect(html).toContain('Red Blend bottle')
    assertTrustBoundary(html)
  })

  it('submits an enquiry and shows acknowledgement', async () => {
    const wrapper = await mountSuspended(EnquirePage)
    await wrapper.get('input[name="name"]').setValue('Asha Mrema')
    await wrapper.get('input[name="email"]').setValue('asha@example.com')
    await wrapper.get('textarea[name="message"]').setValue('Wholesale availability for Red Blend')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(submitEnquiry).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Asha Mrema',
        email: 'asha@example.com',
        message: 'Wholesale availability for Red Blend',
      }),
    )
    const html = wrapper.html()
    expect(html.toLowerCase()).toMatch(/thank|received|acknowledg/)
    assertTrustBoundary(html)
  })
})
