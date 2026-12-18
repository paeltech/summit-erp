import { describe, expect, it } from 'vitest'

describe('Nuxt test utils harness', () => {
  it('exports setup from @nuxt/test-utils/e2e', async () => {
    const mod = await import('@nuxt/test-utils/e2e')
    expect(typeof mod.setup).toBe('function')
  })
})
