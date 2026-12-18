#!/usr/bin/env node
/**
 * Create the enquiry intake table and a restricted Layerbase role for public-api.
 * Reads admin DATABASE_URL from the environment. Never prints connection strings.
 */
import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import postgres from 'postgres'

const adminUrl = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL
if (!adminUrl) {
  console.error('DATABASE_URL required')
  process.exit(1)
}

const role = 'summit_public_api'
const password = randomBytes(24).toString('hex')
const sql = postgres(adminUrl, { ssl: 'require', prepare: false, max: 1, connect_timeout: 10 })

function publicUrlFrom(admin, user, pass, directPort) {
  const parsed = new URL(admin)
  parsed.username = user
  parsed.password = pass
  // Extra SQL roles log in on the direct Postgres port. The shared 5432 pooler
  // accepts them only after Layerbase pooler sync-users.
  parsed.hostname = parsed.hostname.replace('-pooler', '')
  if (directPort) parsed.port = String(directPort)
  return parsed.toString()
}

try {
  await sql`
    create table if not exists crm_enquiry_intake (
      id text primary key not null,
      payload jsonb not null,
      created_at timestamptz default now() not null,
      source text default 'website' not null,
      lead_id text
    )
  `

  const existing = await sql`select 1 from pg_roles where rolname = ${role}`
  if (existing.length === 0) {
    await sql.unsafe(`create role ${role} login password '${password}'`)
  } else {
    await sql.unsafe(`alter role ${role} login password '${password}'`)
  }

  await sql.unsafe(`grant connect on database ${sql.options.database} to ${role}`).catch(() => {})
  await sql.unsafe(`grant usage on schema public to ${role}`)
  await sql.unsafe(`revoke all on all tables in schema public from ${role}`)
  await sql.unsafe(`grant select on cms_published_snapshots to ${role}`)
  await sql.unsafe(`grant insert on crm_enquiry_intake to ${role}`)

  await sql.unsafe(`alter table cms_published_snapshots enable row level security`)
  await sql.unsafe(`drop policy if exists public_api_published_snapshots on cms_published_snapshots`)
  await sql.unsafe(`
    create policy public_api_published_snapshots
    on cms_published_snapshots
    for select
    to ${role}
    using (status = 'published')
  `)

  const [{ port: directPort }] = await sql`select inet_server_port() as port`
  const publicUrl = publicUrlFrom(adminUrl, role, password, directPort)
  const varsPath = resolve(import.meta.dirname, '../.dev.vars')
  writeFileSync(
    varsPath,
    [
      `PUBLIC_DATABASE_URL=${publicUrl}`,
      'PUBLIC_MEDIA_BASE=https://www.summitwine.com',
      'ENQUIRY_RATE_LIMIT=5',
      '',
    ].join('\n'),
    { mode: 0o600 },
  )

  const snapshots = await sql`
    select product_id, status
    from cms_published_snapshots
    order by product_id, publish_version desc
  `
  console.log(
    JSON.stringify({
      ok: true,
      role,
      wroteDevVars: true,
      snapshotStatuses: snapshots.map((row) => ({ productId: row.product_id, status: row.status })),
    }),
  )
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(JSON.stringify({ ok: false, error: message.replace(/postgresql:\/\/\S+/gi, '[redacted]') }))
  process.exit(1)
} finally {
  await sql.end({ timeout: 5 })
}
