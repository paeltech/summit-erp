import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['./tests/global-setup.ts'],
    // Layerbase-backed wrangler preview requests can exceed Vitest's 5s default.
    testTimeout: 20_000,
  },
})
