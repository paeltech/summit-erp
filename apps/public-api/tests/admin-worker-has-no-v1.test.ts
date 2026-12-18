import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('admin Worker does not host the public API', () => {
  it('has no /v1 product or enquiry routes', () => {
    const root = resolve(import.meta.dirname, '../../web/server/api')
    const listing = readFileSync(resolve(import.meta.dirname, '../../web/server/api/cms/products/index.get.ts'), 'utf8')
    expect(listing).toContain('listCmsProducts')
    const forbidden = ['v1/products', 'v1/enquiries']
    for (const token of forbidden) {
      expect(listing.includes(token)).toBe(false)
    }
    expect(root).toContain('apps/web/server/api')
  })
})
