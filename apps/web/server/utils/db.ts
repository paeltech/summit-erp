import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../db/schema/index'

const g = globalThis as typeof globalThis & {
  __summitPg?: ReturnType<typeof postgres>
  __summitDb?: ReturnType<typeof drizzle<typeof schema>>
}

/** Cloudflare Workers UA — TCP via cloudflare:sockets does not reuse reliably to Layerbase. */
export function isCloudflareWorker() {
  try {
    return typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers'
  } catch {
    return false
  }
}

export function getDatabaseUrl() {
  return process.env.DATABASE_URL || ''
}

export function isDemoMode() {
  if (process.env.DEMO_MODE === 'true') return true
  if (process.env.DEMO_MODE === 'false') return false
  return !getDatabaseUrl()
}

function dbUnavailable(message: string): never {
  // Nitro auto-imports createError in the app; scripts/tests fall back to Error.
  const ce = (globalThis as { createError?: (input: { statusCode: number; statusMessage: string }) => Error }).createError
  if (typeof ce === 'function') throw ce({ statusCode: 503, statusMessage: message })
  throw new Error(message)
}

function createPg(url: string) {
  return postgres(url, {
    prepare: false,
    max: 1,
    ssl: 'require',
    connect_timeout: 20,
    idle_timeout: 5,
    max_lifetime: 30,
  })
}

export function resetDbClients() {
  const pg = g.__summitPg
  g.__summitPg = undefined
  g.__summitDb = undefined
  if (pg) {
    void pg.end({ timeout: 1 }).catch(() => {})
  }
}

export function getPg() {
  const url = getDatabaseUrl()
  if (!url) dbUnavailable('DATABASE_URL is not configured')
  if (!g.__summitPg) g.__summitPg = createPg(url)
  return g.__summitPg
}

export function getDb() {
  if (!g.__summitDb) {
    g.__summitDb = drizzle(getPg(), { schema })
  }
  return g.__summitDb
}

/** Close TCP after each Workers request — Layerbase sockets go stale across requests. */
export function shouldResetDbAfterRequest() {
  return isCloudflareWorker() && !isDemoMode()
}
