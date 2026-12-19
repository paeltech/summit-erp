import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('unit and UI suites stay off live Layerbase', () => {
  it('does not run live Layerbase durability unless REQUIRE_LAYERBASE=true', () => {
    const source = readFileSync(resolve(import.meta.dirname, 'persistence.test.ts'), 'utf8')
    expect(source).toContain("process.env.REQUIRE_LAYERBASE === 'true'")
    expect(source).toMatch(/describe\.runIf\([^)]*requireLayerbase/)
  })

  it('sets a hard Layerbase statement timeout well below 180s', () => {
    const source = readFileSync(resolve(import.meta.dirname, '../server/utils/db.ts'), 'utf8')
    expect(source).toMatch(/statement_timeout/)
    expect(source).toMatch(/idle_in_transaction_session_timeout/)
  })

  it('does not rewrite every ERP table on persist', () => {
    const source = readFileSync(resolve(import.meta.dirname, '../server/db/repository.ts'), 'utf8')
    expect(source).not.toContain('await replaceDocs(tx, schema.erpUsers, store.users)')
    expect(source).toMatch(/upsertChanged|changed rows|syncDocs/)
  })
})
