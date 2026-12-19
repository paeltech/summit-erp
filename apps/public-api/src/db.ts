import postgres from 'postgres'
import type { SnapshotRow } from './serialize'

export type PublicEnv = {
  PUBLIC_DATABASE_URL?: string
  PUBLIC_MEDIA_BASE?: string
  TURNSTILE_SECRET_KEY?: string
  TURNSTILE_BYPASS?: string
  ENQUIRY_RATE_LIMIT?: string
  ENVIRONMENT?: string
}

function client(url: string) {
  return postgres(url, {
    prepare: false,
    max: 1,
    ssl: 'require',
    connect_timeout: 10,
    idle_timeout: 5,
    max_lifetime: 30,
    query_timeout: 8,
    connection: {
      application_name: 'summit-public-api',
    },
  })
}

async function withPublicDbOnce<T>(url: string, fn: (sql: postgres.Sql) => Promise<T>) {
  const sql = client(url)
  try {
    await sql`select set_config('statement_timeout', '8000', false)`
    return await fn(sql)
  } finally {
    await sql.end({ timeout: 2 })
  }
}

/** One client per request. Workers cancel sockets owned by a previous request. */
export async function withPublicDb<T>(url: string, fn: (sql: postgres.Sql) => Promise<T>) {
  try {
    return await withPublicDbOnce(url, fn)
  } catch {
    return await withPublicDbOnce(url, fn)
  }
}

export async function listPublishedSnapshots(sql: postgres.Sql): Promise<SnapshotRow[]> {
  const rows = await sql<
    Array<{
      id: string
      product_id: string
      publish_version: number
      published_at: Date
      status: string
      payload: Record<string, unknown>
    }>
  >`
    select distinct on (product_id) id, product_id, publish_version, published_at, status, payload
    from cms_published_snapshots
    where status = 'published'
    order by product_id, publish_version desc
  `
  return rows.map((row) => ({
    id: row.id,
    productId: row.product_id,
    publishVersion: row.publish_version,
    publishedAt: row.published_at.toISOString(),
    status: row.status,
    payload: row.payload || {},
  }))
}

export async function getPublishedSnapshot(sql: postgres.Sql, productId: string): Promise<SnapshotRow | null> {
  const rows = await sql<
    Array<{
      id: string
      product_id: string
      publish_version: number
      published_at: Date
      status: string
      payload: Record<string, unknown>
    }>
  >`
    select id, product_id, publish_version, published_at, status, payload
    from cms_published_snapshots
    where product_id = ${productId} and status = 'published'
    order by publish_version desc
    limit 1
  `
  const row = rows[0]
  if (!row) return null
  return {
    id: row.id,
    productId: row.product_id,
    publishVersion: row.publish_version,
    publishedAt: row.published_at.toISOString(),
    status: row.status,
    payload: row.payload || {},
  }
}

export async function insertEnquiry(
  sql: postgres.Sql,
  input: { id: string; payload: Record<string, unknown> },
) {
  await sql`
    insert into crm_enquiry_intake (id, payload, created_at, source)
    values (${input.id}, ${sql.json(input.payload)}, now(), 'website')
  `
}
