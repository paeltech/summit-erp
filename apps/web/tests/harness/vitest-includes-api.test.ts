import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Vitest harness includes API tests', () => {
  it('Vitest config includes tests/api/**/*.test.ts', () => {
    const configPath = resolve(import.meta.dirname, '../../vitest.config.ts')
    const source = readFileSync(configPath, 'utf8')
    expect(source).toContain('tests/api/**/*.test.ts')
  })

  it('UI close suite uses Vitest happy-dom, not Playwright', () => {
    const uiConfig = readFileSync(resolve(import.meta.dirname, '../../vitest.ui.config.ts'), 'utf8')
    const pkg = readFileSync(resolve(import.meta.dirname, '../../package.json'), 'utf8')
    expect(uiConfig).toContain("domEnvironment: 'happy-dom'")
    expect(uiConfig).toContain('tests/ui/**/*.test.ts')
    expect(pkg).toContain('"test:ui": "vitest run --config vitest.ui.config.ts"')
    expect(pkg).not.toContain('playwright test')
  })
})
