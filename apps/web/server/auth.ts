/**
 * Better Auth on Layerbase PostgreSQL.
 * Demo mode uses /api/demo-auth/* cookie sessions against the in-memory seed store.
 */
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import * as schema from './db/schema/index'
import { getDb, getDatabaseUrl, isDemoMode } from './utils/db'

const g = globalThis as typeof globalThis & { __summitAuth?: ReturnType<typeof betterAuth> }

export function createBetterAuth() {
  if (isDemoMode() || !getDatabaseUrl()) return null
  if (g.__summitAuth) return g.__summitAuth

  const db = getDb()
  g.__summitAuth = betterAuth({
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: { enabled: true },
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
    trustedOrigins: [
      process.env.BETTER_AUTH_URL || 'http://localhost:3000',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:8787',
      'http://127.0.0.1:8787',
    ],
  })
  return g.__summitAuth
}

export const auth = createBetterAuth()
