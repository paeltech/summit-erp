import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(import.meta.dirname, '..')
const FORBIDDEN = ['DATABASE_URL', 'DATABASE_URL_DIRECT', 'PUBLIC_DATABASE_URL', 'HYPERDRIVE']

function walk(dir: string, files: string[] = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.nuxt' || name === '.output' || name === '.wrangler') continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, files)
    else files.push(full)
  }
  return files
}

describe('website has no database credentials', () => {
  it('config and runtime files do not mention DATABASE_URL or DATABASE_URL_DIRECT', () => {
    const files = walk(ROOT).filter((file) =>
      /\.(jsonc?|ts|mjs|js|vue|example|toml)$/.test(file) || file.endsWith('.env.example'),
    )
    expect(files.some((file) => file.endsWith('wrangler.jsonc'))).toBe(true)
    expect(files.some((file) => file.endsWith('nuxt.config.ts'))).toBe(true)
    for (const file of files) {
      if (file.includes('/tests/')) continue
      const source = readFileSync(file, 'utf8')
      for (const key of FORBIDDEN) {
        expect(source.includes(key), `${file} must not contain ${key}`).toBe(false)
      }
    }
  })

  it('process env for the website test run has no DATABASE_URL', () => {
    expect(process.env.WEBSITE_DATABASE_URL).toBeUndefined()
    const wrangler = readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8')
    expect(wrangler).not.toContain('DATABASE_URL')
  })
})
