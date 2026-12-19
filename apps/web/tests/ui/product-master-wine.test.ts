import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#app'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProductsPage from '../../app/pages/make-and-trace/inventory/products/index.vue'
import ProductDetailPage from '../../app/pages/make-and-trace/inventory/products/[id].vue'
import ConfigurationPage from '../../app/pages/admin/configuration.vue'
import { adminSession, labelingOn, tenantConfig, wineProduct } from './helpers'

const api = vi.fn()
const createdProducts = [wineProduct]

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () => adminSession())
mockNuxtImport('useRoute', () => () => ({
  params: { id: 'p-red' },
  path: '/make-and-trace/inventory/products/p-red',
  query: {},
  fullPath: '/make-and-trace/inventory/products/p-red',
}))

function productsPayload() {
  return {
    labeling: labelingOn,
    products: createdProducts,
  }
}

beforeEach(() => {
  wineProduct.vintage = '2024'
  createdProducts.splice(0, createdProducts.length, { ...wineProduct })
  clearNuxtData()
  api.mockReset()
  api.mockImplementation(async (url: string, opts?: { method?: string; body?: Record<string, unknown> }) => {
    const method = (opts?.method || 'GET').toUpperCase()
    if (url === '/api/config') {
      return { productCategories: tenantConfig().productCategories, qcStatuses: tenantConfig().qcStatuses }
    }
    if (url === '/api/products') return productsPayload()
    if (url === '/api/entities/products' && method === 'POST') {
      const body = opts?.body || {}
      const created = {
        ...wineProduct,
        id: 'PRD-UI-1',
        sku: String(body.sku),
        name: String(body.name),
        brand: String(body.brand),
        vintage: String(body.vintage),
        origin: String(body.origin),
        abv: Number(body.abv),
        href: '/make-and-trace/inventory/products/PRD-UI-1',
      }
      createdProducts.push(created)
      return { entity: created }
    }
    if (url === '/api/products/p-red') {
      return {
        labeling: labelingOn,
        product: wineProduct,
        unitLabels: [],
        finishedLots: [],
      }
    }
    if (url === '/api/entities/products/p-red' && method === 'PUT') {
      wineProduct.vintage = String(opts?.body?.vintage || wineProduct.vintage)
      return { entity: { ...wineProduct } }
    }
    if (url === '/api/admin/config' && method === 'GET') return tenantConfig()
    if (url === '/api/admin/config' && method === 'PUT') {
      const body = opts?.body as ReturnType<typeof tenantConfig>
      return { config: body }
    }
    throw new Error(`Unhandled UI api mock: ${method} ${url}`)
  })
})

describe('product master wine UI', () => {
  it('creates a wine finished good with brand, vintage, origin, and ABV', async () => {
    const wrapper = await mountSuspended(ProductsPage, { attachTo: document.body })
    expect(wrapper.text()).toContain('Product labels')
    expect(wrapper.text()).toContain('Summit Reserve Wine')

    const newProduct = wrapper.findAll('button').find((btn) => btn.text() === 'New product')
    expect(newProduct).toBeTruthy()
    await newProduct!.trigger('click')
    await wrapper.vm.$nextTick()

    const form = document.body.querySelector('[data-testid="product-wine-form"]') as HTMLFormElement | null
    expect(form).toBeTruthy()

    const set = async (id: string, value: string) => {
      const input = document.body.querySelector(`#${id}`) as HTMLInputElement
      input.value = value
      input.dispatchEvent(new Event('input'))
    }
    await set('product-sku', 'SW-UI-750')
    await set('product-name', 'UI Red')
    await set('product-family', 'wine')
    await set('product-uom', 'btl')
    await set('product-fill', '750')
    await set('product-brand', 'Summit Reserve Wine')
    await set('product-vintage', '2026')
    await set('product-origin', 'Tanzania')
    await set('product-abv', '13.5')

    form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await vi.waitFor(() => {
      expect(api).toHaveBeenCalledWith(
        '/api/entities/products',
        expect.objectContaining({
          method: 'POST',
          body: expect.objectContaining({
            sku: 'SW-UI-750',
            brand: 'Summit Reserve Wine',
            vintage: '2026',
            origin: 'Tanzania',
            abv: 13.5,
          }),
        }),
      )
    })
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('UI Red')
    })
  })

  it('shows wine attrs on the detail page and saves an edit', async () => {
    const wrapper = await mountSuspended(ProductDetailPage, { attachTo: document.body })
    expect(wrapper.get('[data-testid="product-brand"]').text()).toBe('Summit Reserve Wine')
    expect(wrapper.get('[data-testid="product-vintage"]').text()).toBe('2024')
    expect(wrapper.get('[data-testid="product-origin"]').text()).toBe('Tanzania')
    expect(wrapper.get('[data-testid="product-abv"]').text()).toBe('13.5')

    const edit = wrapper.findAll('button').find((btn) => btn.text() === 'Edit wine attrs')
    await edit!.trigger('click')
    await wrapper.vm.$nextTick()

    const vintage = document.body.querySelector('#edit-vintage') as HTMLInputElement
    vintage.value = '2025'
    vintage.dispatchEvent(new Event('input'))
    const form = document.body.querySelector('[data-testid="product-wine-edit-form"]') as HTMLFormElement
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

    await vi.waitFor(() => {
      expect(api).toHaveBeenCalledWith(
        '/api/entities/products/p-red',
        expect.objectContaining({
          method: 'PUT',
          body: expect.objectContaining({ vintage: '2025' }),
        }),
      )
    })
  })

  it('lets labeling config disable SKU barcodes', async () => {
    const wrapper = await mountSuspended(ConfigurationPage, { attachTo: document.body })
    expect(wrapper.text()).toContain('Enable barcodes')
    expect(wrapper.text()).toContain('SKU-level barcodes')

    const skuToggle = wrapper
      .findAll('label')
      .find((label) => label.text().includes('SKU-level barcodes'))
      ?.get('input')
    expect(skuToggle).toBeTruthy()
    await skuToggle!.setValue(false)

    const save = wrapper.findAll('button').find((btn) => btn.text() === 'Save configuration')
    await save!.trigger('click')

    await vi.waitFor(() => {
      expect(api).toHaveBeenCalledWith(
        '/api/admin/config',
        expect.objectContaining({
          method: 'PUT',
          body: expect.objectContaining({
            labeling: expect.objectContaining({ skuLevelEnabled: false }),
          }),
        }),
      )
    })
    expect(wrapper.text()).toContain('Configuration saved')
  })

  it('hides the SKU barcode on product detail when labeling config turns it off', async () => {
    api.mockImplementation(async (url: string) => {
      if (url === '/api/products/p-red') {
        return {
          labeling: { ...labelingOn, skuLevelEnabled: false },
          product: wineProduct,
          unitLabels: [],
          finishedLots: [],
        }
      }
      throw new Error(`Unhandled UI api mock: ${url}`)
    })

    const wrapper = await mountSuspended(ProductDetailPage)
    expect(wrapper.text()).toContain('SKU barcodes are disabled')
  })
})
