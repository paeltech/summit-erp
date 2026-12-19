import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetchAs, ensureSignedIn, loadWebEnv } from './http'

describe('CMS editor API scope', () => {
  let cookie = ''

  beforeAll(async () => {
    loadWebEnv()
    const session = await ensureSignedIn('cms@summit.local', 'summit123', 'CMS Editor')
    expect(session.cookie).toBeTruthy()
    cookie = session.cookie
  })

  it('cannot read workforce, finance, or HR APIs', async () => {
    for (const path of ['/api/workforce', '/api/finance', '/api/hr/employees']) {
      const res = await apiFetchAs(cookie, path)
      expect([403, 404]).toContain(res.status)
    }
  })

  it('can open CMS products and cannot use admin config', async () => {
    const cms = await apiFetchAs(cookie, '/api/cms/products')
    expect(cms.status).toBe(200)
    const admin = await apiFetchAs(cookie, '/api/admin/config')
    expect(admin.status).toBe(403)
  })
})
