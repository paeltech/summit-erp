import { canWithPermissions, permissionForPath } from '../../lib/rbac'

export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path.startsWith('/auth')) return
  const { user, refresh } = useSession()
  if (!user.value) {
    await refresh()
  }
  if (!user.value) {
    return navigateTo('/auth/sign-in')
  }

  const required = permissionForPath(to.path)
  if (!required) return
  const permissions = user.value.permissions || []
  if (!canWithPermissions(permissions, required)) {
    return navigateTo({
      path: '/auth/access-denied',
      query: { permission: required },
    })
  }
})
