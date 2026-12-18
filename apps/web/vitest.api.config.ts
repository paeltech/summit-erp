import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/api/**/*.test.ts'],
    exclude: ['tests/api/**/*.layerbase.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 320_000,
    globalSetup: ['./tests/api/nuxt-setup.ts'],
  },
})
