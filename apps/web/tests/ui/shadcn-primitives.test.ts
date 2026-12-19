import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import UiPrimitivesPage from '../../app/pages/system/ui-primitives.vue'
import { adminSession } from './helpers'

mockNuxtImport('useSession', () => () => adminSession())

describe('shadcn primitives fixture', () => {
  it('mounts Button, Card, Table, Dialog, Form, Select, Tabs, and Badge', async () => {
    const wrapper = await mountSuspended(UiPrimitivesPage, { attachTo: document.body })

    expect(wrapper.get('[data-testid="ui-button"]').text()).toContain('Primary')
    expect(wrapper.get('[data-testid="ui-card"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="ui-table"]').text()).toContain('SW-RED-750')
    expect(wrapper.get('[data-testid="ui-badge"]').text()).toContain('Ready')
    expect(wrapper.get('[data-testid="ui-tabs"]').text()).toContain('Overview')
    expect(wrapper.get('[data-testid="ui-select"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="ui-form"]').exists()).toBe(true)

    await wrapper.get('[data-testid="ui-dialog-open"]').trigger('click')
    await wrapper.vm.$nextTick()
    expect(document.body.textContent).toContain('Dialog content')
  })
})
