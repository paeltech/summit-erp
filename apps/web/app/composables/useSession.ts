import { authClient } from '../../lib/auth-client'

export type SessionUser = {
  id: string
  email: string
  name: string
  role: string
  facilityId: string
  permissions: string[]
}

export function useSession() {
  const user = useState<SessionUser | null>('session-user', () => null)
  const pending = useState('session-pending', () => false)
  const config = useRuntimeConfig()
  const demoMode = computed(() => config.public.demoMode === true)

  async function refresh(force = false) {
    if (!force && user.value) return
    pending.value = true
    try {
      // useRequestFetch forwards the incoming Cookie header during SSR so
      // auth.global middleware can resolve the session on first paint.
      const requestFetch = import.meta.server ? useRequestFetch() : $fetch
      if (demoMode.value) {
        const res = await requestFetch<{ user: SessionUser | null }>('/api/demo-auth/me')
        user.value = res.user
        return
      }
      const res = await requestFetch<{ user: SessionUser | null }>('/api/session')
      user.value = res.user
    } finally {
      pending.value = false
    }
  }

  async function login(email: string, password: string) {
    if (demoMode.value) {
      const res = await $fetch<{ user: SessionUser }>('/api/demo-auth/login', {
        method: 'POST',
        body: { email, password },
      })
      user.value = res.user
      return res.user
    }

    const { error } = await authClient.signIn.email({ email, password })
    if (error) {
      throw new Error(error.message || 'Sign-in failed')
    }
    await refresh(true)
    if (!user.value) throw new Error('Signed in but session was not established')
    return user.value
  }

  async function logout() {
    if (demoMode.value) {
      await $fetch('/api/demo-auth/logout', { method: 'POST' })
    } else {
      await authClient.signOut()
    }
    user.value = null
    await navigateTo('/auth/sign-in')
  }

  function can(permission: string) {
    const perms = user.value?.permissions || []
    if (perms.includes('admin.*')) return true
    return perms.includes(permission)
  }

  return { user, pending, refresh, login, logout, demoMode, can }
}
