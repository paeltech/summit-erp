#!/usr/bin/env node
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

process.env.DEMO_MODE = 'false'
const require = createRequire(import.meta.url)
const jiti = require(
  resolve(root, 'node_modules/.pnpm/jiti@2.7.0/node_modules/jiti/lib/jiti.cjs'),
)(import.meta.url, { esmResolve: true, interopDefault: true })

const storeMod = jiti(resolve(root, 'server/domain/store.ts'))
const charts = jiti(resolve(root, 'server/domain/charts.ts'))
const seed = jiti(resolve(root, 'server/domain/seed.ts'))

storeMod.clearStoreCache()
const store = await storeMod.ensureStore()
const spend = charts.procurementSpendByCategoryOverTime(store, { range: '30d' })
const inbound = charts.inboundByCategoryOverTime(store, { range: '30d' })
const production = charts.productionOutputByProductOverTime(store, { range: '30d' })
const pipeline = charts.pipelineByStage(store)
const funnel = charts.crmFunnel(store)
const ar = charts.arAging(store)
const qc = charts.qcStatusMix(store)
const fulfillment = charts.fulfillmentMix(store)

const summary = {
  ok: true,
  seedVersion: seed.SEED_VERSION,
  counts: {
    receipts: store.receipts.length,
    workOrders: store.workOrders.length,
    opportunities: store.opportunities.length,
    invoices: store.invoices.length,
    shipments: store.shipments.length,
    actions: store.actions.length,
    maintenanceWos: store.maintenanceWos.length,
    leads: store.leads.length,
  },
  charts: {
    spendCategories: spend.categories.length,
    spendSeries: spend.series.map((s) => s.id),
    inboundCategories: inbound.categories.length,
    inboundSeries: inbound.series.map((s) => s.id),
    productionCategories: production.categories.length,
    productionSeries: production.series.map((s) => s.id),
    pipeline: pipeline.map((p) => ({ label: p.label, value: p.value })),
    funnel: funnel.map((p) => ({ label: p.label, value: p.value })),
    ar: ar.map((p) => ({ label: p.label, value: p.value })),
    qcStatuses: qc.map((p) => p.label),
    fulfillment: fulfillment.map((p) => ({ label: p.label, value: p.value })),
  },
}

const dense =
  spend.categories.length >= 6 &&
  spend.series.length >= 4 &&
  inbound.series.length >= 4 &&
  production.categories.length >= 6 &&
  production.series.length >= 3 &&
  pipeline.every((p) => p.value > 0) &&
  ar.every((p) => p.value > 0)

summary.ok = dense
console.log(JSON.stringify(summary, null, 2))
process.exit(dense ? 0 : 1)
