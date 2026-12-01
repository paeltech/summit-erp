/**
 * Cookie-aware fetch for SSR page data.
 * useRequestFetch forwards the incoming Cookie header on the server so
 * authenticated APIs don't 401 on first paint (SEN-20).
 */
export function useApiFetch() {
  return useRequestFetch()
}
