import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../db/schema/index'

const g = globalThis as typeof globalThis & {
  __summitPg?: ReturnType<typeof postgres>
  __summitDb?: ReturnType<typeof drizzle<typeof schema>>
  __summitPgTimeouts?: Promise<void>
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

/** Fail a hung Layerbase statement well below the old 180s suite timeout. */
export const LAYERBASE_STATEMENT_TIMEOUT_MS = 15_000
export const LAYERBASE_IDLE_IN_TRANSACTION_TIMEOUT_MS = 15_000
export const LAYERBASE_LOCK_TIMEOUT_MS = 10_000

function createPg(url: string) {
  // Layerbase pooler rejects statement_timeout as a startup parameter (08P01).
  // Apply statement_timeout / idle_in_transaction_session_timeout after connect.
  return postgres(url, {
    prepare: false,
    max: 1,
    ssl: 'require',
    connect_timeout: 10,
    idle_timeout: 5,
    max_lifetime: 30,
    query_timeout: 16,
    connection: {
      application_name: 'summit-erp',
    },
  })
}

/** Apply session timeouts after connect. Pooler forbids these as startup parameters. */
export async function ensureLayerbaseTimeouts() {
  if (!getDatabaseUrl() || isDemoMode()) return
  const sql = getPg()
  if (!g.__summitPgTimeouts) {
    g.__summitPgTimeouts = (async () => {
      await sql`select set_config('statement_timeout', ${String(LAYERBASE_STATEMENT_TIMEOUT_MS)}, false)`
      await sql`select set_config('idle_in_transaction_session_timeout', ${String(LAYERBASE_IDLE_IN_TRANSACTION_TIMEOUT_MS)}, false)`
      await sql`select set_config('lock_timeout', ${String(LAYERBASE_LOCK_TIMEOUT_MS)}, false)`
    })().catch((error) => {
      g.__summitPgTimeouts = undefined
      throw error
    })
  }
  await g.__summitPgTimeouts
}

/** Drop leftover idle-in-transaction sessions that still hold the ERP persist lock. */
export async function clearIdleInTransactionLeftovers() {
  if (!getDatabaseUrl() || isDemoMode()) return
  try {
    await ensureLayerbaseTimeouts()
    const sql = getPg()
    await sql`
      select pg_terminate_backend(pid)
      from pg_stat_activity
      where datname = current_database()
        and pid <> pg_backend_pid()
        and state = 'idle in transaction'
        and application_name = 'summit-erp'
        and xact_start < now() - interval '8 seconds'
    `
  } catch {
    // Layerbase pool users may lack terminate rights; timeouts still fail the hung session.
  }
}

export function resetDbClients() {
  const pg = g.__summitPg
  g.__summitPg = undefined
  g.__summitDb = undefined
  g.__summitPgTimeouts = undefined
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
