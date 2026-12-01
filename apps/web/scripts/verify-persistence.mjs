#!/usr/bin/env node
/**
 * Smoke: load store from Postgres, mutate a receipt-like field via repository,
 * clear process cache, reload, confirm durability.
 */
import { createRequire } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')

const envPath = resolve(root, '.env')
if (existsSync(envPath)) {
  for (const raw of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

const require = createRequire(import.meta.url)
const jiti = require(
  resolve(root, 'node_modules/.pnpm/jiti@2.7.0/node_modules/jiti/lib/jiti.cjs'),
)(import.meta.url, { esmResolve: true, interopDefault: true })

process.env.DEMO_MODE = 'false'
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL required')
  process.exit(1)
}

const storeMod = jiti(resolve(root, 'server/domain/store.ts'))
const repo = jiti(resolve(root, 'server/db/repository.ts'))

const marker = `persist-smoke-${Date.now()}`

async function main() {
  storeMod.clearStoreCache()
  const store = await storeMod.ensureStore()
  const beforeRoles = store.roles.length
  const beforeProducts = store.products.length

  // Mutate admin config labeling prefix + a journal/idempotency key.
  store.config.labeling.barcodePrefix = marker.slice(-8)
  store.idempotency[marker] = 'SMOKE-OK'
  store.journal.unshift({
    id: `EVT-SMOKE-${marker.slice(-6)}`,
    type: 'PersistenceSmoke',
    actorId: 'u-admin',
    actorName: 'Smoke',
    at: new Date().toISOString(),
    facilityId: store.facilities[0]?.id || 'fac-moshi',
    payload: { marker },
    idempotencyKey: marker,
  })
  await storeMod.persistStore(store)

  // Simulate process restart
  storeMod.clearStoreCache()
  const reloaded = await storeMod.ensureStore()

  const ok =
    reloaded.config.labeling.barcodePrefix === marker.slice(-8) &&
    reloaded.idempotency[marker] === 'SMOKE-OK' &&
    reloaded.journal.some((j) => j.idempotencyKey === marker) &&
    reloaded.roles.length === beforeRoles &&
    reloaded.products.length === beforeProducts &&
    reloaded.unitLabels.length > 0

  const productCount = await repo.countErpProducts()

  console.log(JSON.stringify({
    ok,
    productCount,
    roles: reloaded.roles.length,
    unitLabels: reloaded.unitLabels.length,
    barcodePrefix: reloaded.config.labeling.barcodePrefix,
    idempotencyHit: reloaded.idempotency[marker],
    journalHit: reloaded.journal.some((j) => j.idempotencyKey === marker),
  }, null, 2))

  // Best-effort cleanup of smoke marker (keep tables seeded).
  delete reloaded.idempotency[marker]
  reloaded.journal = reloaded.journal.filter((j) => j.idempotencyKey !== marker)
  // Restore a stable prefix if we overwrote it
  if (reloaded.config.labeling.barcodePrefix === marker.slice(-8)) {
    reloaded.config.labeling.barcodePrefix = 'SUM'
  }
  await storeMod.persistStore(reloaded)

  process.exit(ok ? 0 : 1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
