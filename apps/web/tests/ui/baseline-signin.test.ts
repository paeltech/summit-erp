import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { describe, expect, it, vi } from 'vitest'
import SignInPage from '../../app/pages/auth/sign-in.vue'
import AppSidebar from '../../app/components/shell/AppSidebar.vue'
import { adminSession } from './helpers'

const { login, navigateTo } = vi.hoisted(() => ({
  login: vi.fn(async () => ({ id: 'u-admin', email: 'admin@summit.local' })),
  navigateTo: vi.fn(),
}))

mockNuxtImport('useSession', () => () => ({
  ...adminSession(),
  login,
}))

mockNuxtImport('navigateTo', () => navigateTo)

describe('baseline sign-in UI', () => {
  it('submits admin credentials and leaves the sign-in form', async () => {
    const wrapper = await mountSuspended(SignInPage)
    expect(wrapper.get('h1').text()).toBe('Sign in')

    await wrapper.get('#email').setValue('admin@summit.local')
    await wrapper.get('#password').setValue('summit123')
    await wrapper.get('form').trigger('submit.prevent')
    await wrapper.vm.$nextTick()

    expect(login).toHaveBeenCalledWith('admin@summit.local', 'summit123')
    expect(navigateTo).toHaveBeenCalledWith('/')
  })

  it('shows Make / Sell / Run journeys in the admin rail', async () => {
    const wrapper = await mountSuspended(AppSidebar)
    const text = wrapper.text()
    expect(text).toContain('Make & Trace')
    expect(text).toContain('Sell & Settle')
    expect(text).toContain('Run & Improve')
  })
})
