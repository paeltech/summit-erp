import { eq } from 'drizzle-orm'
import { ERP_SEED_META_KEY, erpMeta, erpProducts } from '../../db/schema/index'
import { getDatabaseUrl, getDb, getPg, isDemoMode } from '../../utils/db'

export default defineEventHandler(async () => {
  if (isDemoMode()) {
    return { ok: true, mode: 'demo', database: false, erp: false }
  }
  const url = getDatabaseUrl()
  if (!url) {
    throw createError({ statusCode: 503, statusMessage: 'DATABASE_URL missing' })
  }
  const sql = getPg()
  const rows = await sql`select current_database() as db, current_user as db_user, now() as ts`
  const db = getDb()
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
})
