export default defineEventHandler((event) => {
  deleteCookie(event, 'summit_session', { path: '/' })
  return { ok: true }
})
