/**
 * Better Auth on Layerbase PostgreSQL.
 * Demo mode uses /api/demo-auth/* cookie sessions against the in-memory seed store.
 */
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import * as schema from './db/schema/index'
import { getDb, getDatabaseUrl, isCloudflareWorker, isDemoMode } from './utils/db'

type BetterAuthInstance = ReturnType<typeof betterAuth>

const g = globalThis as typeof globalThis & { __summitAuth?: BetterAuthInstance }

function buildBetterAuth() {
  const db = getDb()
  return betterAuth({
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
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 60,
      },
    },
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
}

export function createBetterAuth() {
  if (isDemoMode() || !getDatabaseUrl()) return null
  // Workers close the Layerbase socket after each request. Rebuild so the next
  // request does not keep a Better Auth adapter bound to the ended client.
  if (isCloudflareWorker()) return buildBetterAuth()
  if (g.__summitAuth) return g.__summitAuth
  g.__summitAuth = buildBetterAuth()
  return g.__summitAuth
}
