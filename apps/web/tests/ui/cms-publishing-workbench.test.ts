import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { clearNuxtData } from '#app'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AppSidebar from '../../app/components/shell/AppSidebar.vue'
import CmsProductPage from '../../app/pages/cms/products/[id].vue'
import ProductDetailPage from '../../app/pages/make-and-trace/inventory/products/[id].vue'
import { adminSession, wineProduct } from './helpers'

const api = vi.fn()
const cmsUser = {
  id: 'u-cms',
  email: 'cms@summit.local',
  name: 'CMS Editor',
  role: 'cms_editor',
  facilityId: 'fac-moshi',
  permissions: ['cms.read', 'cms.write', 'cms.publish'],
}

let sessionFactory = () => adminSession()

mockNuxtImport('useApiFetch', () => () => api)
mockNuxtImport('useSession', () => () => sessionFactory())
mockNuxtImport('useRoute', () => () => ({
  params: { id: 'p-red' },
  path: '/cms/products/p-red',
  query: {},
  fullPath: '/cms/products/p-red',
}))

const workbench = {
  erp: {
    id: 'p-red',
    sku: wineProduct.sku,
    name: wineProduct.name,
    brand: wineProduct.brand,
    vintage: wineProduct.vintage,
    origin: wineProduct.origin,
    abv: wineProduct.abv,
    fillMl: wineProduct.fillMl,
    status: 'approved',
  },
  content: {
    marketingDescription: '',
    tastingNotes: '',
    foodPairing: '',
    servingRecommendations: '',
    seoTitle: '',
    seoDescription: '',
  },
  media: [] as Array<{ id: string; url: string; approved: boolean }>,
  publish: { status: 'draft', publishVersion: 0 },
}

beforeEach(() => {
  clearNuxtData()
  api.mockReset()
  sessionFactory = () => adminSession({
    user: { value: cmsUser },
    can: (permission: string) => cmsUser.permissions.includes(permission),
  })
  api.mockImplementation(async (url: string, opts?: { method?: string; body?: Record<string, unknown> }) => {
    const method = (opts?.method || 'GET').toUpperCase()
    if (url === '/api/cms/products/p-red') return workbench
    if (url === '/api/cms/products/p-red/content' && method === 'PUT') {
      Object.assign(workbench.content, opts?.body || {})
      return { content: workbench.content }
    }
    if (url === '/api/cms/products/p-red/media' && method === 'POST') {
      workbench.media = [{ id: 'media-1', url: 'https://media.local/p-red.jpg', approved: true }]
      return { media: workbench.media[0] }
    }
    if (url === '/api/cms/products/p-red/preview' && method === 'POST') {
      return { payload: { ...workbench.erp, ...workbench.content, media: workbench.media } }
    }
    if (url === '/api/cms/products/p-red/publish' && method === 'POST') {
      workbench.publish = { status: 'published', publishVersion: 1 }
      return { status: 'published', publishVersion: 1, payload: { brand: workbench.erp.brand } }
    }
    if (url === '/api/cms/products/p-red/snapshot') {
      return { status: workbench.publish.status, payload: { brand: workbench.erp.brand } }
    }
    if (url === '/api/products/p-red') {
      return { labeling: {}, product: wineProduct, unitLabels: [], finishedLots: [] }
    }
    throw new Error(`Unhandled UI api mock: ${method} ${url}`)
  })
})

describe('CMS publishing workbench UI', () => {
  it('shows CMS nav only for the CMS editor', async () => {
    const wrapper = await mountSuspended(AppSidebar)
    const text = wrapper.text()
    expect(text).toContain('CMS')
    expect(text).not.toContain('Make & Trace')
    expect(text).not.toContain('Workforce')
    expect(text).not.toContain('Finance')
  })

  it('locks wine attrs and lets the editor preview and publish', async () => {
    const wrapper = await mountSuspended(CmsProductPage, { attachTo: document.body })
    expect(wrapper.text()).toContain('Summit Reserve Wine')
    const brand = wrapper.get('[data-testid="cms-locked-brand"]')
    expect((brand.element as HTMLInputElement).disabled).toBe(true)

    await wrapper.get('[data-testid="cms-marketing-description"]').setValue('Estate red blend for dinner')
    await wrapper.get('[data-testid="cms-save-content"]').trigger('click')
    await wrapper.get('[data-testid="cms-media-file"]').setValue('')
    await wrapper.get('[data-testid="cms-preview"]').trigger('click')
    await wrapper.get('[data-testid="cms-publish"]').trigger('click')
    await wrapper.vm.$nextTick()

    expect(api).toHaveBeenCalledWith('/api/cms/products/p-red/content', expect.objectContaining({ method: 'PUT' }))
    expect(api).toHaveBeenCalledWith('/api/cms/products/p-red/preview', expect.objectContaining({ method: 'POST' }))
    expect(api).toHaveBeenCalledWith('/api/cms/products/p-red/publish', expect.objectContaining({ method: 'POST' }))
  })

  it('lets admin edit ERP wine attrs without requiring a snapshot rewrite in the CMS page', async () => {
    sessionFactory = () => adminSession()
    const wrapper = await mountSuspended(ProductDetailPage, { attachTo: document.body })
    expect(wrapper.text()).toContain('Summit Reserve Wine')
    expect(wrapper.text()).toMatch(/2024/)
  })
})
