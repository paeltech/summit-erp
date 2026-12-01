/**
 * Keep period + facility on the URL when navigating between ERP screens
 * so global filters stay ERP-wide without pinning to a single page.
 */
export default defineNuxtRouteMiddleware((to, from) => {
  if (!from?.name && !from?.path) return
  // Skip auth / public surfaces
  if (to.path.startsWith('/auth')) return

  const range = (to.query.range as string | undefined) || (from.query.range as string | undefined)
  const facility = (to.query.facility as string | undefined) || (from.query.facility as string | undefined)

  const needsRange = Boolean(range) && to.query.range !== range
  const needsFacility = Boolean(facility) && to.query.facility !== facility
  if (!needsRange && !needsFacility) return

  return navigateTo(
    {
      path: to.path,
      query: {
        ...to.query,
        ...(needsRange && range ? { range } : {}),
        ...(needsFacility && facility ? { facility } : {}),
      },
      hash: to.hash,
    },
    { replace: true },
  )
})
