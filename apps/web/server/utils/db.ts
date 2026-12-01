import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../db/schema/index'

const g = globalThis as typeof globalThis & {
  __summitPg?: ReturnType<typeof postgres>
  __summitDb?: ReturnType<typeof drizzle<typeof schema>>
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

export function getPg() {
  const url = getDatabaseUrl()
  if (!url) dbUnavailable('DATABASE_URL is not configured')
  if (!g.__summitPg) {
    g.__summitPg = postgres(url, {
      prepare: false,
      max: 5,
      ssl: 'require',
      connect_timeout: 20,
    })
  }
  return g.__summitPg
}

export function getDb() {
  if (!g.__summitDb) {
    g.__summitDb = drizzle(getPg(), { schema })
  }
  return g.__summitDb
}
