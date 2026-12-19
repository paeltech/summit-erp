#!/usr/bin/env node
/** Prove the public role cannot read operational ERP tables. Never prints URLs. */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import postgres from 'postgres'

function readDevVar(name) {
  const text = readFileSync(resolve(import.meta.dirname, '../.dev.vars'), 'utf8')
  const line = text.split('\n').find((row) => row.startsWith(`${name}=`))
  return line ? line.slice(name.length + 1) : ''
}

const url = process.env.PUBLIC_DATABASE_URL || readDevVar('PUBLIC_DATABASE_URL')
if (!url) {
  console.error(JSON.stringify({ ok: false, error: 'PUBLIC_DATABASE_URL missing' }))
  process.exit(1)
}

const sql = postgres(url, { ssl: 'require', prepare: false, max: 1, connect_timeout: 8 })

async function denied(label, query) {
  try {
    await query()
    return { label, denied: false }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { label, denied: /permission denied|42501/i.test(message), message: message.replace(/postgresql:\/\/\S+/gi, '[redacted]') }
  }
}

try {
  const who = await sql`select current_user as role`
  const snapshots = await sql`select product_id, status from cms_published_snapshots`
  const products = await denied('erp_products', () => sql`select id from erp_products limit 1`)
  const employees = await denied('erp_employees', () => sql`select id from erp_employees limit 1`)
  const hrJobs = await denied('erp_hr_jobs', () => sql`select id from erp_hr_jobs limit 1`)
  const hrLeave = await denied('erp_hr_leave', () => sql`select id from erp_hr_leave limit 1`)
  const hrAttendance = await denied('erp_hr_attendance', () => sql`select id from erp_hr_attendance limit 1`)
  const dayCloseTemplates = await denied('erp_day_close_templates', () => sql`select id from erp_day_close_templates limit 1`)
  const intakeRead = await denied('crm_enquiry_intake_select', () => sql`select id from crm_enquiry_intake limit 1`)
  const unpublished = snapshots.filter((row) => row.status !== 'published')
  const result = {
    ok:
      who[0]?.role === 'summit_public_api' &&
      products.denied &&
      employees.denied &&
      hrJobs.denied &&
      hrLeave.denied &&
      hrAttendance.denied &&
      dayCloseTemplates.denied &&
      intakeRead.denied &&
      unpublished.length === 0,
    role: who[0]?.role,
    publishedVisible: snapshots.length,
    unpublishedVisible: unpublished.length,
    products,
    employees,
    hrJobs,
    hrLeave,
    hrAttendance,
    dayCloseTemplates,
    intakeRead,
  }
  console.log(JSON.stringify(result))
  if (!result.ok) process.exit(1)
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(JSON.stringify({ ok: false, error: message.replace(/postgresql:\/\/\S+/gi, '[redacted]') }))
  process.exit(1)
} finally {
  await sql.end({ timeout: 3 })
}
