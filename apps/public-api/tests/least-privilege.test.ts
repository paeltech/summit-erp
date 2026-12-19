import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('public API least privilege config', () => {
  it('does not reuse the admin DATABASE_URL secret name as the Worker binding contract', () => {
    const wrangler = readFileSync(resolve(import.meta.dirname, '../wrangler.jsonc'), 'utf8')
    const example = readFileSync(resolve(import.meta.dirname, '../.env.example'), 'utf8')
    expect(example).toContain('PUBLIC_DATABASE_URL')
    expect(wrangler).not.toMatch(/"DATABASE_URL"/)
    expect(example).not.toMatch(/^DATABASE_URL=/m)
  })
})
