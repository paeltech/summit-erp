import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(import.meta.dirname, '..')

function walk(dir: string, files: string[] = []) {
  if (!existsSync(dir)) return files
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.nuxt' || name === '.output' || name === '.wrangler') continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, files)
    else files.push(full)
  }
  return files
}

describe('website server routes stay off the admin API', () => {
  it('does not proxy admin /api/* and has no Layerbase writes', () => {
    const runtimeFiles = walk(ROOT).filter((file) => {
      if (file.includes('/tests/')) return false
      return /\.(ts|mjs|js|vue)$/.test(file)
    })
    expect(runtimeFiles.length).toBeGreaterThan(0)
    for (const file of runtimeFiles) {
      const source = readFileSync(file, 'utf8')
      expect(source, file).not.toMatch(/\/api\/products|\/api\/inventory|\/api\/crm|\/api\/cms/)
      expect(source, file).not.toMatch(/postgres\(|from 'postgres'|from \"postgres\"/)
      expect(source, file).not.toMatch(/127\.0\.0\.1:8787|localhost:8787/)
    }
  })

  it('has an orchestration entry that can run admin, public-api, and website together', () => {
    const rootPackage = readFileSync(resolve(ROOT, '../../package.json'), 'utf8')
    expect(rootPackage).toContain('dev:public')
    const script = resolve(ROOT, '../../scripts/dev-public.mjs')
    expect(existsSync(script)).toBe(true)
    const source = readFileSync(script, 'utf8')
    expect(source).toContain('public-api')
    expect(source).toContain('website')
    expect(source).toContain('web')
  })
})
