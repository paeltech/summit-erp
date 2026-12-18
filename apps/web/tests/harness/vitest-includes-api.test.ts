import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Vitest harness includes API tests', () => {
  it('Vitest config includes tests/api/**/*.test.ts', () => {
    const configPath = resolve(import.meta.dirname, '../../vitest.config.ts')
    const source = readFileSync(configPath, 'utf8')
    expect(source).toContain('tests/api/**/*.test.ts')
  })
})
