import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(import.meta.dirname, '..')

describe('enquiry posts go to public-api only', () => {
  it('website enquiry helpers target public-api and never write Layerbase', () => {
    const client = readFileSync(resolve(ROOT, 'app/utils/public-api.ts'), 'utf8')
    expect(client).toContain('/v1/enquiries')
    expect(client).toContain('NUXT_PUBLIC_API_BASE')
    expect(client).not.toMatch(/postgres|layerbase|crm_enquiry_intake/i)
    expect(client).not.toContain('/api/crm')
  })
})
