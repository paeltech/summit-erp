#!/usr/bin/env node
/**
 * One live Layerbase check for Phase 3. Never prints connection strings.
 * Expects local public-api on PUBLIC_API_BASE and admin DATABASE_URL in env.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import postgres from 'postgres'

const BASE = process.env.PUBLIC_API_BASE || 'http://127.0.0.1:8788'
const FORBIDDEN = /unitCost|physical|recipe|bom|payroll|dayClose|accountId/

function readDevVar(name) {
  const text = readFileSync(resolve(import.meta.dirname, '../.dev.vars'), 'utf8')
  const line = text.split('\n').find((row) => row.startsWith(`${name}=`))
  return line ? line.slice(name.length + 1) : ''
}

function redact(message) {
  return String(message).replace(/postgresql:\/\/\S+/gi, '[redacted]')
}

async function denied(sql, label, query) {
  try {
    await query()
    return { label, denied: false }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { label, denied: /permission denied|42501/i.test(message), message: redact(message) }
  }
}

const publicUrl = process.env.PUBLIC_DATABASE_URL || readDevVar('PUBLIC_DATABASE_URL')
const adminUrl = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL
if (!publicUrl || !adminUrl) {
  console.error(JSON.stringify({ ok: false, error: 'PUBLIC_DATABASE_URL and DATABASE_URL required' }))
  process.exit(1)
}

const publicSql = postgres(publicUrl, { ssl: 'require', prepare: false, max: 1, connect_timeout: 8 })
const adminSql = postgres(adminUrl, { ssl: 'require', prepare: false, max: 1, connect_timeout: 8 })
const restored = []

try {
  const who = await publicSql`select current_user as role`
  const products = await denied(publicSql, 'erp_products', () => publicSql`select id from erp_products limit 1`)
  const employees = await denied(publicSql, 'erp_employees', () => publicSql`select id from erp_employees limit 1`)
  const hrJobs = await denied(publicSql, 'erp_hr_jobs', () => publicSql`select id from erp_hr_jobs limit 1`)
  const hrLeave = await denied(publicSql, 'erp_hr_leave', () => publicSql`select id from erp_hr_leave limit 1`)
  const hrAttendance = await denied(publicSql, 'erp_hr_attendance', () => publicSql`select id from erp_hr_attendance limit 1`)
  const dayCloseTemplates = await denied(publicSql, 'erp_day_close_templates', () => publicSql`select id from erp_day_close_templates limit 1`)

  const list = await fetch(`${BASE}/v1/products`, { headers: { origin: 'https://www.summitwine.com' } })
  const listBody = await list.json()
  const published = await fetch(`${BASE}/v1/products/p-red`)
  const unpublished = await fetch(`${BASE}/v1/products/p-noir`)
  const publishedBody = published.ok ? await published.json() : null

  const publishedRows = await adminSql`
    select id, status from cms_published_snapshots
    where product_id = 'p-red' and status = 'published'
  `
  for (const row of publishedRows) restored.push(row.id)
  if (restored.length) {
    await adminSql`
      update cms_published_snapshots
      set status = 'unpublished'
      where id in ${adminSql(restored)}
    `
  }
  const hidden = await fetch(`${BASE}/v1/products/p-red`)
  if (restored.length) {
    await adminSql`
      update cms_published_snapshots
      set status = 'published'
      where id in ${adminSql(restored)}
    `
  }
  const visibleAgain = await fetch(`${BASE}/v1/products/p-red`)

  const result = {
    ok:
      who[0]?.role === 'summit_public_api' &&
      products.denied &&
      employees.denied &&
      hrJobs.denied &&
      hrLeave.denied &&
      hrAttendance.denied &&
      dayCloseTemplates.denied &&
      list.status === 200 &&
      Array.isArray(listBody.products) &&
      !FORBIDDEN.test(JSON.stringify(listBody)) &&
      published.status === 200 &&
      publishedBody?.id === 'p-red' &&
      !FORBIDDEN.test(JSON.stringify(publishedBody)) &&
      unpublished.status === 404 &&
      hidden.status === 404 &&
      visibleAgain.status === 200,
    role: who[0]?.role,
    productsDenied: products.denied,
    employeesDenied: employees.denied,
    hrJobsDenied: hrJobs.denied,
    hrLeaveDenied: hrLeave.denied,
    hrAttendanceDenied: hrAttendance.denied,
    dayCloseTemplatesDenied: dayCloseTemplates.denied,
    listStatus: list.status,
    publishedCount: Array.isArray(listBody.products) ? listBody.products.length : null,
    pRedPublished: published.status,
    pNoirUnpublished: unpublished.status,
    hiddenAfterUnpublish: hidden.status,
    visibleAfterRepublish: visibleAgain.status,
  }
  console.log(JSON.stringify(result))
  if (!result.ok) process.exit(1)
} catch (error) {
  if (restored.length) {
    await adminSql`
      update cms_published_snapshots
      set status = 'published'
      where id in ${adminSql(restored)}
    `.catch(() => {})
  }
  console.error(JSON.stringify({ ok: false, error: redact(error instanceof Error ? error.message : error) }))
  process.exit(1)
} finally {
  await publicSql.end({ timeout: 2 }).catch(() => {})
  await adminSql.end({ timeout: 2 }).catch(() => {})
}
