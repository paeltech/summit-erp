#!/usr/bin/env node
/**
 * Additive ERP schema apply against Layerbase without touching Better Auth tables.
 * Prefer this over `drizzle-kit push` when auth tables already exist.
 */
import postgres from 'postgres'

const url = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL required')
  process.exit(1)
}

const sql = postgres(url, { ssl: 'require', prepare: false, max: 1 })

const statements = [
  `CREATE TABLE IF NOT EXISTS "erp_meta" (
    "key" text PRIMARY KEY NOT NULL,
    "value" text NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_users" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_roles" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_facilities" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_tenant_config" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_products" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_unit_labels" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_suppliers" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_requisitions" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_purchase_orders" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_trips" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_goods_receipts" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_incoming_lots" (
    "id" text PRIMARY KEY NOT NULL,
    "product_id" text NOT NULL,
    "qc_status" text NOT NULL,
    "physical" real DEFAULT 0 NOT NULL,
    "eligible" real DEFAULT 0 NOT NULL,
    "reserved" real DEFAULT 0 NOT NULL,
    "available" real DEFAULT 0 NOT NULL,
    "rejected" real DEFAULT 0 NOT NULL,
    "in_transit" real DEFAULT 0 NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_tanks" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_inspections" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_work_definitions" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_work_orders" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_finished_lots" (
    "id" text PRIMARY KEY NOT NULL,
    "product_id" text NOT NULL,
    "qc_status" text NOT NULL,
    "physical" real DEFAULT 0 NOT NULL,
    "eligible" real DEFAULT 0 NOT NULL,
    "reserved" real DEFAULT 0 NOT NULL,
    "available" real DEFAULT 0 NOT NULL,
    "rejected" real DEFAULT 0 NOT NULL,
    "in_transit" real DEFAULT 0 NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_crm_accounts" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_contacts" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_leads" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_opportunities" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_activities" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_campaigns" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_sales_orders" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_shipments" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_invoices" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_assets" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_maintenance_wos" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_employees" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_attendance_exceptions" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_actions" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_metrics" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_idempotency" (
    "key" text PRIMARY KEY NOT NULL,
    "source_id" text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "memberships" (
    "id" text PRIMARY KEY NOT NULL,
    "user_id" text NOT NULL,
    "role" text NOT NULL,
    "facility_id" text NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "journal_events" (
    "id" text PRIMARY KEY NOT NULL,
    "type" text NOT NULL,
    "actor_id" text NOT NULL,
    "actor_name" text DEFAULT '' NOT NULL,
    "at" timestamp with time zone NOT NULL,
    "facility_id" text NOT NULL,
    "source_type" text,
    "source_id" text,
    "payload" jsonb NOT NULL,
    "idempotency_key" text
  )`,
  `ALTER TABLE "journal_events" ADD COLUMN IF NOT EXISTS "actor_name" text DEFAULT '' NOT NULL`,
  `CREATE TABLE IF NOT EXISTS "cms_product_content" (
    "id" text PRIMARY KEY NOT NULL,
    "product_id" text NOT NULL,
    "marketing_description" text DEFAULT '' NOT NULL,
    "tasting_notes" text DEFAULT '' NOT NULL,
    "food_pairing" text DEFAULT '' NOT NULL,
    "serving_recommendations" text DEFAULT '' NOT NULL,
    "seo_title" text DEFAULT '' NOT NULL,
    "seo_description" text DEFAULT '' NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_by" text DEFAULT '' NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "cms_product_media" (
    "id" text PRIMARY KEY NOT NULL,
    "product_id" text NOT NULL,
    "r2_key" text NOT NULL,
    "url" text NOT NULL,
    "alt" text DEFAULT '' NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "approved" boolean DEFAULT false NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "cms_publish_state" (
    "product_id" text PRIMARY KEY NOT NULL,
    "status" text DEFAULT 'draft' NOT NULL,
    "published_at" timestamp with time zone,
    "published_by" text,
    "publish_version" integer DEFAULT 0 NOT NULL,
    "snapshot_id" text
  )`,
  `CREATE TABLE IF NOT EXISTS "cms_published_snapshots" (
    "id" text PRIMARY KEY NOT NULL,
    "product_id" text NOT NULL,
    "publish_version" integer NOT NULL,
    "payload" jsonb NOT NULL,
    "published_at" timestamp with time zone DEFAULT now() NOT NULL,
    "published_by" text DEFAULT '' NOT NULL,
    "status" text DEFAULT 'published' NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_hr_jobs" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_hr_leave" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_hr_attendance" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "erp_day_close_templates" (
    "id" text PRIMARY KEY NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "ops_day_sessions" (
    "id" text PRIMARY KEY NOT NULL,
    "employee_id" text NOT NULL,
    "close_unit_key" text NOT NULL,
    "data" jsonb NOT NULL,
    UNIQUE ("employee_id", "close_unit_key")
  )`,
  `CREATE TABLE IF NOT EXISTS "ops_day_session_lines" (
    "id" text PRIMARY KEY NOT NULL,
    "session_id" text NOT NULL,
    "data" jsonb NOT NULL
  )`,
  `REVOKE ALL ON TABLE "ops_day_sessions" FROM summit_public_api`,
  `REVOKE ALL ON TABLE "ops_day_session_lines" FROM summit_public_api`,
  `CREATE TABLE IF NOT EXISTS "crm_enquiry_intake" (
    "id" text PRIMARY KEY NOT NULL,
    "payload" jsonb NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "source" text DEFAULT 'website' NOT NULL,
    "lead_id" text
  )`,
]

try {
  for (const statement of statements) {
    try {
      await sql.unsafe(statement)
    } catch (error) {
      if (!/^REVOKE /i.test(statement)) throw error
    }
  }
  const tables = await sql`
    select table_name from information_schema.tables
    where table_schema = 'public' and (table_name like 'erp_%' or table_name like 'cms_%' or table_name like 'crm_%' or table_name like 'ops_%')
    order by table_name`
  console.log(JSON.stringify({
    ok: true,
    tables: tables.map((t) => t.table_name),
    count: tables.length,
  }, null, 2))
} finally {
  await sql.end({ timeout: 5 })
}
