import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/persistence.test.ts', 'tests/api/**/*.layerbase.test.ts', 'tests/api/health-db.test.ts'],
    testTimeout: 180_000,
    hookTimeout: 320_000,
    fileParallelism: false,
    globalSetup: ['./tests/api/nuxt-setup.ts'],
  },
})
