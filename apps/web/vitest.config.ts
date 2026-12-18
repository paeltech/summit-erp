import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/api/**/*.test.ts'],
    exclude: ['tests/api/**', 'tests/worker/**', 'tests/ui/**', 'e2e/**', 'node_modules/**'],
  },
})
