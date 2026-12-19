/**
 * Drizzle schema for Layerbase PostgreSQL.
 * Auth tables match the Layerbase Auth Server / Better Auth scaffold already on the DB
 * (includes admin-plugin columns). ERP tables cover every ErpStore aggregate.
 */
import { pgTable, text, timestamp, jsonb, boolean, real, integer, unique } from 'drizzle-orm/pg-core'
import type {
  Account,
  ActionItem,
  Activity,
  Asset,
  AttendanceException,
  Campaign,
  Contact,
  DayCloseLine,
  DayCloseSession,
  DayCloseTemplate,
  Employee,
  Facility,
  HrAttendance,
  HrJob,
  HrLeaveRequest,
  FinishedLot,
  GoodsReceipt,
  IncomingLot,
  Inspection,
  Invoice,
  JournalEvent,
  Lead,
  MaintenanceWo,
  MetricDefinition,
  Opportunity,
  Product,
  PurchaseOrder,
  Requisition,
  RoleDefinition,
  SalesOrder,
  Shipment,
  Supplier,
  Tank,
  TenantConfig,
  Trip,
  UnitLabel,
  User,
  WorkDefinition,
  WorkOrder,
} from '../../domain/types'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  role: text('role'),
  banned: boolean('banned'),
  banReason: text('banReason'),
  banExpires: timestamp('banExpires', { withTimezone: true }),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull().references(() => user.id),
  impersonatedBy: text('impersonatedBy'),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull().references(() => user.id),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
})

/** Seed / runtime metadata (seed_version, etc.). */
export const erpMeta = pgTable('erp_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/** App/demo users (distinct from Better Auth `user`). */
export const erpUsers = pgTable('erp_users', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<User>().notNull(),
})

export const erpRoles = pgTable('erp_roles', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<RoleDefinition>().notNull(),
})

export const erpFacilities = pgTable('erp_facilities', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Facility>().notNull(),
})

/** Singleton tenant config (admin taxonomies + labeling / barcode / QR). */
export const erpTenantConfig = pgTable('erp_tenant_config', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<TenantConfig>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const erpProducts = pgTable('erp_products', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Product>().notNull(),
})

export const erpUnitLabels = pgTable('erp_unit_labels', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<UnitLabel>().notNull(),
})

export const erpSuppliers = pgTable('erp_suppliers', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Supplier>().notNull(),
})

export const erpRequisitions = pgTable('erp_requisitions', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Requisition>().notNull(),
})

export const erpPurchaseOrders = pgTable('erp_purchase_orders', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<PurchaseOrder>().notNull(),
})

export const erpTrips = pgTable('erp_trips', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Trip>().notNull(),
})

export const erpGoodsReceipts = pgTable('erp_goods_receipts', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<GoodsReceipt>().notNull(),
})

export const erpIncomingLots = pgTable('erp_incoming_lots', {
  id: text('id').primaryKey(),
  productId: text('product_id').notNull(),
  qcStatus: text('qc_status').notNull(),
  physical: real('physical').notNull().default(0),
  eligible: real('eligible').notNull().default(0),
  reserved: real('reserved').notNull().default(0),
  available: real('available').notNull().default(0),
  rejected: real('rejected').notNull().default(0),
  inTransit: real('in_transit').notNull().default(0),
  data: jsonb('data').$type<IncomingLot>().notNull(),
})

export const erpTanks = pgTable('erp_tanks', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Tank>().notNull(),
})

export const erpInspections = pgTable('erp_inspections', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Inspection>().notNull(),
})

export const erpWorkDefinitions = pgTable('erp_work_definitions', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<WorkDefinition>().notNull(),
})

export const erpWorkOrders = pgTable('erp_work_orders', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<WorkOrder>().notNull(),
})

export const erpFinishedLots = pgTable('erp_finished_lots', {
  id: text('id').primaryKey(),
  productId: text('product_id').notNull(),
  qcStatus: text('qc_status').notNull(),
  physical: real('physical').notNull().default(0),
  eligible: real('eligible').notNull().default(0),
  reserved: real('reserved').notNull().default(0),
  available: real('available').notNull().default(0),
  rejected: real('rejected').notNull().default(0),
  inTransit: real('in_transit').notNull().default(0),
  data: jsonb('data').$type<FinishedLot>().notNull(),
})

export const erpCrmAccounts = pgTable('erp_crm_accounts', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Account>().notNull(),
})

export const erpContacts = pgTable('erp_contacts', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Contact>().notNull(),
})

export const erpLeads = pgTable('erp_leads', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Lead>().notNull(),
})

export const erpOpportunities = pgTable('erp_opportunities', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Opportunity>().notNull(),
})

export const erpActivities = pgTable('erp_activities', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Activity>().notNull(),
})

export const erpCampaigns = pgTable('erp_campaigns', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Campaign>().notNull(),
})

export const erpSalesOrders = pgTable('erp_sales_orders', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<SalesOrder>().notNull(),
})

export const erpShipments = pgTable('erp_shipments', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Shipment>().notNull(),
})

export const erpInvoices = pgTable('erp_invoices', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Invoice>().notNull(),
})

export const erpAssets = pgTable('erp_assets', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Asset>().notNull(),
})

export const erpMaintenanceWos = pgTable('erp_maintenance_wos', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<MaintenanceWo>().notNull(),
})

export const erpEmployees = pgTable('erp_employees', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<Employee>().notNull(),
})

export const erpAttendanceExceptions = pgTable('erp_attendance_exceptions', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<AttendanceException>().notNull(),
})

export const erpActions = pgTable('erp_actions', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<ActionItem>().notNull(),
})

export const erpMetrics = pgTable('erp_metrics', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<MetricDefinition>().notNull(),
})

export const journalEvents = pgTable('journal_events', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  actorId: text('actor_id').notNull(),
  actorName: text('actor_name').notNull().default(''),
  at: timestamp('at', { withTimezone: true }).notNull(),
  facilityId: text('facility_id').notNull(),
  sourceType: text('source_type'),
  sourceId: text('source_id'),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  idempotencyKey: text('idempotency_key'),
})

export const erpIdempotency = pgTable('erp_idempotency', {
  key: text('key').primaryKey(),
  sourceId: text('source_id').notNull(),
})

/** Optional membership mirror of erp_users for Layerbase sketches / future org scoping. */
export const memberships = pgTable('memberships', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  role: text('role').notNull(),
  facilityId: text('facility_id').notNull(),
})

/** @deprecated sketch — prefer erp_incoming_lots / erp_finished_lots. Kept empty-compatible. */
export const inventoryLots = pgTable('inventory_lots', {
  id: text('id').primaryKey(),
  productId: text('product_id').notNull(),
  physical: real('physical').notNull().default(0),
  eligible: real('eligible').notNull().default(0),
  reserved: real('reserved').notNull().default(0),
  available: real('available').notNull().default(0),
  rejected: real('rejected').notNull().default(0),
  inTransit: real('in_transit').notNull().default(0),
  qcStatus: text('qc_status').notNull(),
})

/** @deprecated sketch — prefer erp_crm_accounts. */
export const crmAccounts = pgTable('crm_accounts', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  region: text('region').notNull(),
  ownerId: text('owner_id').notNull(),
  creditLimit: real('credit_limit').notNull(),
  terms: text('terms').notNull(),
  status: text('status').notNull(),
})

export const cmsProductContent = pgTable('cms_product_content', {
  id: text('id').primaryKey(),
  productId: text('product_id').notNull(),
  marketingDescription: text('marketing_description').notNull().default(''),
  tastingNotes: text('tasting_notes').notNull().default(''),
  foodPairing: text('food_pairing').notNull().default(''),
  servingRecommendations: text('serving_recommendations').notNull().default(''),
  seoTitle: text('seo_title').notNull().default(''),
  seoDescription: text('seo_description').notNull().default(''),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  updatedBy: text('updated_by').notNull().default(''),
})

export const cmsProductMedia = pgTable('cms_product_media', {
  id: text('id').primaryKey(),
  productId: text('product_id').notNull(),
  r2Key: text('r2_key').notNull(),
  url: text('url').notNull(),
  alt: text('alt').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  approved: boolean('approved').notNull().default(false),
})

export const cmsPublishState = pgTable('cms_publish_state', {
  productId: text('product_id').primaryKey(),
  status: text('status').notNull().default('draft'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  publishedBy: text('published_by'),
  publishVersion: integer('publish_version').notNull().default(0),
  snapshotId: text('snapshot_id'),
})

export const cmsPublishedSnapshots = pgTable('cms_published_snapshots', {
  id: text('id').primaryKey(),
  productId: text('product_id').notNull(),
  publishVersion: integer('publish_version').notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
  publishedBy: text('published_by').notNull().default(''),
  status: text('status').notNull().default('published'),
})

export const erpHrJobs = pgTable('erp_hr_jobs', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<HrJob>().notNull(),
})

export const erpHrLeave = pgTable('erp_hr_leave', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<HrLeaveRequest>().notNull(),
})

export const erpHrAttendance = pgTable('erp_hr_attendance', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<HrAttendance>().notNull(),
})

export const erpDayCloseTemplates = pgTable('erp_day_close_templates', {
  id: text('id').primaryKey(),
  data: jsonb('data').$type<DayCloseTemplate>().notNull(),
})

export const opsDaySessions = pgTable(
  'ops_day_sessions',
  {
    id: text('id').primaryKey(),
    employeeId: text('employee_id').notNull(),
    closeUnitKey: text('close_unit_key').notNull(),
    data: jsonb('data').$type<DayCloseSession>().notNull(),
  },
  (table) => [unique('ops_day_sessions_employee_unit').on(table.employeeId, table.closeUnitKey)],
)

export const opsDaySessionLines = pgTable('ops_day_session_lines', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  data: jsonb('data').$type<DayCloseLine>().notNull(),
})

export const crmEnquiryIntake = pgTable('crm_enquiry_intake', {
  id: text('id').primaryKey(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  source: text('source').notNull().default('website'),
  leadId: text('lead_id'),
})

export const ERP_SEED_META_KEY = 'seed_version'
