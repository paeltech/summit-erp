/**
 * Postgres repository for the full ErpStore aggregate set.
 * Reads/writes run inside a single transaction so quantity, journal, and
 * idempotency maps stay consistent with journey mutations.
 */
import { eq, sql } from 'drizzle-orm'
import { createSeedStore, SEED_VERSION } from '../domain/seed'
import type {
  ErpStore,
  FinishedLot,
  IncomingLot,
  JournalEvent,
  TenantConfig,
} from '../domain/types'
import { getDb } from '../utils/db'
import * as schema from './schema/index'
import { ERP_SEED_META_KEY } from './schema/index'

type Db = ReturnType<typeof getDb>
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

type DocTable = {
  id: typeof schema.erpUsers.id
  data: typeof schema.erpUsers.data
}

async function readDocs<T extends { id: string }>(
  db: Db | Tx,
  table: DocTable,
): Promise<T[]> {
  const rows = await db.select().from(table as typeof schema.erpUsers)
  return rows.map((r) => r.data as T)
}

async function replaceDocs<T extends { id: string }>(
  tx: Tx,
  table: DocTable,
  rows: T[],
) {
  await tx.delete(table as typeof schema.erpUsers)
  if (!rows.length) return
  await tx.insert(table as typeof schema.erpUsers).values(
    rows.map((row) => ({ id: row.id, data: row })),
  )
}

function lotQtyColumns(lot: IncomingLot | FinishedLot) {
  const q = lot.quantities
  return {
    productId: lot.productId,
    qcStatus: lot.qcStatus,
    physical: q.physical,
    eligible: q.eligible,
    reserved: q.reserved,
    available: q.available,
    rejected: q.rejected,
    inTransit: q.inTransit,
  }
}

export async function loadErpStoreFromDb(db: Db | Tx = getDb()): Promise<ErpStore | null> {
  const meta = await db
    .select()
    .from(schema.erpMeta)
    .where(eq(schema.erpMeta.key, ERP_SEED_META_KEY))
    .limit(1)
  if (!meta[0]) return null

  const [
    users,
    roles,
    facilities,
    configRows,
    products,
    unitLabels,
    suppliers,
    requisitions,
    purchaseOrders,
    trips,
    receipts,
    incomingLotRows,
    tanks,
    inspections,
    workDefinitions,
    workOrders,
    finishedLotRows,
    accounts,
    contacts,
    leads,
    opportunities,
    activities,
    campaigns,
    salesOrders,
    shipments,
    invoices,
    assets,
    maintenanceWos,
    employees,
    attendanceExceptions,
    actions,
    metrics,
    journalRows,
    idemRows,
  ] = await Promise.all([
    readDocs(db, schema.erpUsers),
    readDocs(db, schema.erpRoles),
    readDocs(db, schema.erpFacilities),
    db.select().from(schema.erpTenantConfig).where(eq(schema.erpTenantConfig.id, 'default')).limit(1),
    readDocs(db, schema.erpProducts),
    readDocs(db, schema.erpUnitLabels),
    readDocs(db, schema.erpSuppliers),
    readDocs(db, schema.erpRequisitions),
    readDocs(db, schema.erpPurchaseOrders),
    readDocs(db, schema.erpTrips),
    readDocs(db, schema.erpGoodsReceipts),
    db.select().from(schema.erpIncomingLots),
    readDocs(db, schema.erpTanks),
    readDocs(db, schema.erpInspections),
    readDocs(db, schema.erpWorkDefinitions),
    readDocs(db, schema.erpWorkOrders),
    db.select().from(schema.erpFinishedLots),
    readDocs(db, schema.erpCrmAccounts),
    readDocs(db, schema.erpContacts),
    readDocs(db, schema.erpLeads),
    readDocs(db, schema.erpOpportunities),
    readDocs(db, schema.erpActivities),
    readDocs(db, schema.erpCampaigns),
    readDocs(db, schema.erpSalesOrders),
    readDocs(db, schema.erpShipments),
    readDocs(db, schema.erpInvoices),
    readDocs(db, schema.erpAssets),
    readDocs(db, schema.erpMaintenanceWos),
    readDocs(db, schema.erpEmployees),
    readDocs(db, schema.erpAttendanceExceptions),
    readDocs(db, schema.erpActions),
    readDocs(db, schema.erpMetrics),
    db.select().from(schema.journalEvents),
    db.select().from(schema.erpIdempotency),
  ])

  const config = (configRows[0]?.data as TenantConfig | undefined) ?? createSeedStore().config

  const journal: JournalEvent[] = journalRows
    .map((row) => ({
      id: row.id,
      type: row.type,
      actorId: row.actorId,
      actorName: row.actorName || '',
      at: row.at instanceof Date ? row.at.toISOString() : String(row.at),
      facilityId: row.facilityId,
      sourceType: row.sourceType ?? undefined,
      sourceId: row.sourceId ?? undefined,
      payload: (row.payload || {}) as Record<string, unknown>,
      idempotencyKey: row.idempotencyKey ?? undefined,
    }))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))

  const idempotency: Record<string, string> = {}
  for (const row of idemRows) idempotency[row.key] = row.sourceId

  return {
    users: users as ErpStore['users'],
    roles: roles as ErpStore['roles'],
    facilities: facilities as ErpStore['facilities'],
    config,
    products: products as ErpStore['products'],
    unitLabels: unitLabels as ErpStore['unitLabels'],
    suppliers: suppliers as ErpStore['suppliers'],
    requisitions: requisitions as ErpStore['requisitions'],
    purchaseOrders: purchaseOrders as ErpStore['purchaseOrders'],
    trips: trips as ErpStore['trips'],
    receipts: receipts as ErpStore['receipts'],
    incomingLots: incomingLotRows.map((r) => r.data),
    tanks: tanks as ErpStore['tanks'],
    inspections: inspections as ErpStore['inspections'],
    workDefinitions: workDefinitions as ErpStore['workDefinitions'],
    workOrders: workOrders as ErpStore['workOrders'],
    finishedLots: finishedLotRows.map((r) => r.data),
    accounts: accounts as ErpStore['accounts'],
    contacts: contacts as ErpStore['contacts'],
    leads: leads as ErpStore['leads'],
    opportunities: opportunities as ErpStore['opportunities'],
    activities: activities as ErpStore['activities'],
    campaigns: campaigns as ErpStore['campaigns'],
    salesOrders: salesOrders as ErpStore['salesOrders'],
    shipments: shipments as ErpStore['shipments'],
    invoices: invoices as ErpStore['invoices'],
    assets: assets as ErpStore['assets'],
    maintenanceWos: maintenanceWos as ErpStore['maintenanceWos'],
    employees: employees as ErpStore['employees'],
    attendanceExceptions: attendanceExceptions as ErpStore['attendanceExceptions'],
    actions: actions as ErpStore['actions'],
    metrics: metrics as ErpStore['metrics'],
    journal,
    idempotency,
  }
}

/** Serialize full-store rewrites so overlapping persist calls cannot interleave DELETE/INSERT. */
const ERP_STORE_LOCK = 87201401

export async function saveErpStoreToDb(store: ErpStore, db: Db = getDb()): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${ERP_STORE_LOCK})`)
    await replaceDocs(tx, schema.erpUsers, store.users)
    await replaceDocs(tx, schema.erpRoles, store.roles)
    await replaceDocs(tx, schema.erpFacilities, store.facilities)

    await tx.delete(schema.erpTenantConfig)
    await tx.insert(schema.erpTenantConfig).values({
      id: 'default',
      data: store.config,
      updatedAt: new Date(),
    })

    await replaceDocs(tx, schema.erpProducts, store.products)
    await replaceDocs(tx, schema.erpUnitLabels, store.unitLabels)
    await replaceDocs(tx, schema.erpSuppliers, store.suppliers)
    await replaceDocs(tx, schema.erpRequisitions, store.requisitions)
    await replaceDocs(tx, schema.erpPurchaseOrders, store.purchaseOrders)
    await replaceDocs(tx, schema.erpTrips, store.trips)
    await replaceDocs(tx, schema.erpGoodsReceipts, store.receipts)

    await tx.delete(schema.erpIncomingLots)
    if (store.incomingLots.length) {
      await tx.insert(schema.erpIncomingLots).values(
        store.incomingLots.map((lot) => ({
          id: lot.id,
          ...lotQtyColumns(lot),
          data: lot,
        })),
      )
    }

    await replaceDocs(tx, schema.erpTanks, store.tanks)
    await replaceDocs(tx, schema.erpInspections, store.inspections)
    await replaceDocs(tx, schema.erpWorkDefinitions, store.workDefinitions)
    await replaceDocs(tx, schema.erpWorkOrders, store.workOrders)

    await tx.delete(schema.erpFinishedLots)
    if (store.finishedLots.length) {
      await tx.insert(schema.erpFinishedLots).values(
        store.finishedLots.map((lot) => ({
          id: lot.id,
          ...lotQtyColumns(lot),
          data: lot,
        })),
      )
    }

    await replaceDocs(tx, schema.erpCrmAccounts, store.accounts)
    await replaceDocs(tx, schema.erpContacts, store.contacts)
    await replaceDocs(tx, schema.erpLeads, store.leads)
    await replaceDocs(tx, schema.erpOpportunities, store.opportunities)
    await replaceDocs(tx, schema.erpActivities, store.activities)
    await replaceDocs(tx, schema.erpCampaigns, store.campaigns)
    await replaceDocs(tx, schema.erpSalesOrders, store.salesOrders)
    await replaceDocs(tx, schema.erpShipments, store.shipments)
    await replaceDocs(tx, schema.erpInvoices, store.invoices)
    await replaceDocs(tx, schema.erpAssets, store.assets)
    await replaceDocs(tx, schema.erpMaintenanceWos, store.maintenanceWos)
    await replaceDocs(tx, schema.erpEmployees, store.employees)
    await replaceDocs(tx, schema.erpAttendanceExceptions, store.attendanceExceptions)
    await replaceDocs(tx, schema.erpActions, store.actions)
    await replaceDocs(tx, schema.erpMetrics, store.metrics)

    await tx.delete(schema.journalEvents)
    if (store.journal.length) {
      await tx.insert(schema.journalEvents).values(
        store.journal.map((event) => ({
          id: event.id,
          type: event.type,
          actorId: event.actorId,
          actorName: event.actorName,
          at: new Date(event.at),
          facilityId: event.facilityId,
          sourceType: event.sourceType,
          sourceId: event.sourceId,
          payload: event.payload,
          idempotencyKey: event.idempotencyKey,
        })),
      )
    }

    await tx.delete(schema.erpIdempotency)
    const idemEntries = Object.entries(store.idempotency)
    if (idemEntries.length) {
      await tx.insert(schema.erpIdempotency).values(
        idemEntries.map(([key, sourceId]) => ({ key, sourceId })),
      )
    }

    await tx.delete(schema.memberships)
    if (store.users.length) {
      await tx.insert(schema.memberships).values(
        store.users.map((u) => ({
          id: `mem-${u.id}`,
          userId: u.id,
          role: u.role,
          facilityId: u.facilityId,
        })),
      )
    }

    await tx
      .insert(schema.erpMeta)
      .values({
        key: ERP_SEED_META_KEY,
        value: SEED_VERSION,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.erpMeta.key,
        set: { value: SEED_VERSION, updatedAt: new Date() },
      })
  })
}

/** Idempotent seed: writes fixtures only when meta missing or force=true. */
export async function seedErpStoreToDb(options?: {
  force?: boolean
  store?: ErpStore
}): Promise<{ seeded: boolean; seedVersion: string; forced: boolean }> {
  const db = getDb()
  const force = options?.force === true
  const existing = await db
    .select()
    .from(schema.erpMeta)
    .where(eq(schema.erpMeta.key, ERP_SEED_META_KEY))
    .limit(1)

  if (existing[0] && !force) {
    return { seeded: false, seedVersion: existing[0].value, forced: false }
  }

  const store = options?.store ?? createSeedStore()
  await saveErpStoreToDb(store, db)
  return { seeded: true, seedVersion: SEED_VERSION, forced: force }
}

export async function countErpProducts(): Promise<number> {
  const rows = await getDb().select({ id: schema.erpProducts.id }).from(schema.erpProducts)
  return rows.length
}
