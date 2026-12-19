import { ensureStore } from '../domain/store'
import { isDemoMode, resetDbClients, shouldResetDbAfterRequest } from '../utils/db'

/**
 * Warm the ErpStore cache for every API request.
 * Demo mode stays in-memory; Layerbase loads (and idempotently seeds) from Postgres.
 */
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', async (event) => {
    const path = event.path || ''
    if (!path.startsWith('/api/')) return
    // Avoid racing Layerbase TCP with the dedicated health client.
    if (path.startsWith('/api/health/')) return
    // Health + auth bootstrap should still work if DB is briefly slow; ensureStore handles demo.
    try {
      await ensureStore()
    } catch (error) {
      if (isDemoMode()) return
      // Let the request handler surface DB errors on routes that need the store.
      console.warn('[erp-store] ensureStore failed', error)
    }
  })

  // Workers → Layerbase TCP sockets go stale when reused across requests.
  nitroApp.hooks.hook('afterResponse', () => {
    if (shouldResetDbAfterRequest()) resetDbClients()
  })
})
