import { describe, expect, it } from 'vitest'
import { corsHeadersForOrigin, isAllowedPublicOrigin } from '../src/cors'

describe('public API CORS policy', () => {
  it('allows the public website origin and documented local test origins', () => {
    expect(isAllowedPublicOrigin('https://www.summitwine.com')).toBe(true)
    expect(isAllowedPublicOrigin('http://127.0.0.1:3001')).toBe(true)
    expect(isAllowedPublicOrigin('http://localhost:3001')).toBe(true)
    expect(corsHeadersForOrigin('https://www.summitwine.com')['access-control-allow-origin']).toBe(
      'https://www.summitwine.com',
    )
  })

  it('rejects the admin host as a browser origin', () => {
    expect(isAllowedPublicOrigin('https://erp.summitwine.com')).toBe(false)
    expect(corsHeadersForOrigin('https://erp.summitwine.com')['access-control-allow-origin']).toBeUndefined()
  })
})
