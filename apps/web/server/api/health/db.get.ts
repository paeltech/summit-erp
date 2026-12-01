import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { ERP_SEED_META_KEY, erpMeta, erpProducts } from '../../db/schema/index'
import * as schema from '../../db/schema/index'
import { getDatabaseUrl, isDemoMode } from '../../utils/db'

export default defineEventHandler(async () => {
  if (isDemoMode()) {
    return { ok: true, mode: 'demo', database: false, erp: false }
  }
  const url = getDatabaseUrl()
  if (!url) {
    throw createError({ statusCode: 503, statusMessage: 'DATABASE_URL missing' })
  }

  // Dedicated one-shot client — avoids sharing Workers TCP sockets with other requests.
  const sql = postgres(url, {
    prepare: false,
    max: 1,
    ssl: 'require',
    connect_timeout: 20,
    idle_timeout: 5,
    max_lifetime: 30,
  })
  try {
    const rows = await sql`select current_database() as db, current_user as db_user, now() as ts`
    const db = drizzle(sql, { schema })
    const meta = await db.select().from(erpMeta).where(eq(erpMeta.key, ERP_SEED_META_KEY)).limit(1)
    const products = await db.select({ id: erpProducts.id }).from(erpProducts)
    return {
      ok: true,
      mode: 'layerbase',
      database: true,
      erp: true,
      seedVersion: meta[0]?.value ?? null,
      productCount: products.length,
      db: rows[0]?.db,
      dbUser: rows[0]?.db_user,
      ts: rows[0]?.ts,
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Layerbase connection failed'
    throw createError({ statusCode: 503, statusMessage: message })
  } finally {
    await sql.end({ timeout: 2 }).catch(() => {})
  }
})
