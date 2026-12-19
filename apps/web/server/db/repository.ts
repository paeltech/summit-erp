/**
 * Postgres repository for the full ErpStore aggregate set.
 * Reads/writes run inside a single transaction so quantity, journal, and
 * idempotency maps stay consistent with journey mutations.
 */
import { eq, inArray, sql } from 'drizzle-orm'
import { createSeedStore, SEED_VERSION } from '../domain/seed'
import type {
  DayCloseLine,
  DayCloseSession,
  ErpStore,
  FinishedLot,
  IncomingLot,
  JournalEvent,
  TenantConfig,
} from '../domain/types'
import { clearIdleInTransactionLeftovers, ensureLayerbaseTimeouts, getDb } from '../utils/db'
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

async function readDocsSafe<T extends { id: string }>(db: Db | Tx, table: DocTable): Promise<T[]> {
  try {
    return await readDocs<T>(db, table)
  } catch {
    return []
  }
}

async function readDayCloseSessions(db: Db | Tx): Promise<DayCloseSession[]> {
  try {
    const sessions = await db.select().from(schema.opsDaySessions)
    const lines = await db.select().from(schema.opsDaySessionLines)
    const bySession = new Map<string, DayCloseLine[]>()
    for (const row of lines) {
      const list = bySession.get(row.sessionId) || []
      list.push(row.data)
      bySession.set(row.sessionId, list)
    }
    return sessions.map((row) => ({
      ...row.data,
      employeeId: row.employeeId,
      closeUnitKey: row.closeUnitKey,
      lines: bySession.get(row.id) || row.data.lines || [],
    }))
  } catch {
    return []
  }
}

async function syncDayCloseSessions(tx: Tx, sessions: DayCloseSession[], previous?: DayCloseSession[]) {
  const prior = previous ? new Map(previous.map((row) => [row.id, row])) : new Map((await readDayCloseSessions(tx)).map((row) => [row.id, row]))
  const nextIds = new Set(sessions.map((row) => row.id))
  const removed = [...prior.keys()].filter((id) => !nextIds.has(id))
  if (removed.length) {
    await tx.delete(schema.opsDaySessionLines).where(inArray(schema.opsDaySessionLines.sessionId, removed))
    await tx.delete(schema.opsDaySessions).where(inArray(schema.opsDaySessions.id, removed))
  }
  for (const session of sessions) {
    const existing = prior.get(session.id)
    if (!existing) {
      await tx.insert(schema.opsDaySessions).values({
        id: session.id,
        employeeId: session.employeeId,
        closeUnitKey: session.closeUnitKey,
        data: session,
      })
    } else if (!sameJson(existing, session)) {
      await tx
        .update(schema.opsDaySessions)
        .set({ employeeId: session.employeeId, closeUnitKey: session.closeUnitKey, data: session })
        .where(eq(schema.opsDaySessions.id, session.id))
    }
    const priorLines = new Map((existing?.lines || []).map((line) => [line.id, line]))
    const nextLineIds = new Set(session.lines.map((line) => line.id))
    const removedLines = [...priorLines.keys()].filter((id) => !nextLineIds.has(id))
    if (removedLines.length) {
      await tx.delete(schema.opsDaySessionLines).where(inArray(schema.opsDaySessionLines.id, removedLines))
    }
    for (const line of session.lines) {
      const priorLine = priorLines.get(line.id)
      if (!priorLine) {
        await tx.insert(schema.opsDaySessionLines).values({ id: line.id, sessionId: session.id, data: line })
      } else if (!sameJson(priorLine, line)) {
        await tx.update(schema.opsDaySessionLines).set({ data: line, sessionId: session.id }).where(eq(schema.opsDaySessionLines.id, line.id))
      }
    }
  }
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value && typeof value === 'object') {
    const input = value as Record<string, unknown>
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(input).sort()) {
      if (input[key] !== undefined) out[key] = sortKeys(input[key])
    }
    return out
  }
  return value
}

function sameJson(a: unknown, b: unknown) {
  return JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b))
}

/** Upsert inserted/updated docs and delete removed ids. Unchanged rows keep their xmin. */
async function syncDocs<T extends { id: string }>(
  tx: Tx,
  table: DocTable,
  rows: T[],
  previousRows: T[] | undefined,
) {
  const docTable = table as typeof schema.erpUsers
  const previous = previousRows
    ? new Map(previousRows.map((row) => [row.id, row]))
    : new Map((await readDocs<T>(tx, table)).map((row) => [row.id, row]))

  const nextIds = new Set(rows.map((row) => row.id))
  const removed = [...previous.keys()].filter((id) => !nextIds.has(id))
  const inserted: T[] = []
  const updated: T[] = []
  for (const row of rows) {
    const prior = previous.get(row.id)
    if (!prior) inserted.push(row)
    else if (!sameJson(prior, row)) updated.push(row)
  }

  if (removed.length) {
    await tx.delete(docTable).where(inArray(docTable.id, removed))
  }
  if (inserted.length) {
    await tx.insert(docTable).values(inserted.map((row) => ({ id: row.id, data: row })))
  }
  for (const row of updated) {
    await tx.update(docTable).set({ data: row }).where(eq(docTable.id, row.id))
  }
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
  if (db === getDb()) await ensureLayerbaseTimeouts()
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
  // Load HR collections after the main fan-out so a missing table cannot poison Layerbase max:1.
  const hrJobs = await readDocsSafe<ErpStore['hrJobs'][number]>(db, schema.erpHrJobs)
  const hrLeaveRequests = await readDocsSafe<ErpStore['hrLeaveRequests'][number]>(db, schema.erpHrLeave)
  const hrAttendance = await readDocsSafe<ErpStore['hrAttendance'][number]>(db, schema.erpHrAttendance)
  const dayCloseTemplates = await readDocsSafe<ErpStore['dayCloseTemplates'][number]>(db, schema.erpDayCloseTemplates)
  const dayCloseSessions = await readDayCloseSessions(db)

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
    hrJobs: (hrJobs || []) as ErpStore['hrJobs'],
    hrLeaveRequests: (hrLeaveRequests || []) as ErpStore['hrLeaveRequests'],
    hrAttendance: (hrAttendance || []) as ErpStore['hrAttendance'],
    dayCloseTemplates: (dayCloseTemplates || []) as ErpStore['dayCloseTemplates'],
    dayCloseSessions: (dayCloseSessions || []) as ErpStore['dayCloseSessions'],
    actions: actions as ErpStore['actions'],
    metrics: metrics as ErpStore['metrics'],
    journal,
    idempotency,
  }
}

/** Serialize changed-row persists so overlapping saves cannot interleave. */
const ERP_STORE_LOCK = 87201401

async function syncLots(
  tx: Tx,
  table: typeof schema.erpIncomingLots | typeof schema.erpFinishedLots,
  rows: Array<IncomingLot | FinishedLot>,
  previousRows: Array<IncomingLot | FinishedLot> | undefined,
) {
  const previous = previousRows
    ? new Map(previousRows.map((row) => [row.id, row]))
    : new Map((await tx.select().from(table)).map((row) => [row.id, row.data]))

  const nextIds = new Set(rows.map((row) => row.id))
  const removed = [...previous.keys()].filter((id) => !nextIds.has(id))
  if (removed.length) {
    await tx.delete(table).where(inArray(table.id, removed))
  }
  for (const lot of rows) {
    const prior = previous.get(lot.id)
    if (prior && sameJson(prior, lot)) continue
    const values = { id: lot.id, ...lotQtyColumns(lot), data: lot }
    if (!prior) {
      await tx.insert(table).values(values)
    } else {
      await tx.update(table).set(values).where(eq(table.id, lot.id))
    }
  }
}

function journalRow(event: JournalEvent) {
  return {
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
  }
}

export async function saveErpStoreToDb(
  store: ErpStore,
  db: Db = getDb(),
  previous?: ErpStore | null,
): Promise<void> {
  await ensureLayerbaseTimeouts()
  await clearIdleInTransactionLeftovers()
  await db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('statement_timeout', '15000', true)`)
    await tx.execute(sql`select set_config('idle_in_transaction_session_timeout', '15000', true)`)
    await tx.execute(sql`select set_config('lock_timeout', '10000', true)`)
    await tx.execute(sql`select pg_advisory_xact_lock(${ERP_STORE_LOCK})`)
    const baseline = previous ?? (await loadErpStoreFromDb(tx))

    await syncDocs(tx, schema.erpUsers, store.users, baseline?.users)
    await syncDocs(tx, schema.erpRoles, store.roles, baseline?.roles)
    await syncDocs(tx, schema.erpFacilities, store.facilities, baseline?.facilities)

    if (!baseline || !sameJson(baseline.config, store.config)) {
      await tx
        .insert(schema.erpTenantConfig)
        .values({
          id: 'default',
          data: store.config,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: schema.erpTenantConfig.id,
          set: { data: store.config, updatedAt: new Date() },
        })
    }

    await syncDocs(tx, schema.erpProducts, store.products, baseline?.products)
    await syncDocs(tx, schema.erpUnitLabels, store.unitLabels, baseline?.unitLabels)
    await syncDocs(tx, schema.erpSuppliers, store.suppliers, baseline?.suppliers)
    await syncDocs(tx, schema.erpRequisitions, store.requisitions, baseline?.requisitions)
    await syncDocs(tx, schema.erpPurchaseOrders, store.purchaseOrders, baseline?.purchaseOrders)
    await syncDocs(tx, schema.erpTrips, store.trips, baseline?.trips)
    await syncDocs(tx, schema.erpGoodsReceipts, store.receipts, baseline?.receipts)
    await syncLots(tx, schema.erpIncomingLots, store.incomingLots, baseline?.incomingLots)
    await syncDocs(tx, schema.erpTanks, store.tanks, baseline?.tanks)
    await syncDocs(tx, schema.erpInspections, store.inspections, baseline?.inspections)
    await syncDocs(tx, schema.erpWorkDefinitions, store.workDefinitions, baseline?.workDefinitions)
    await syncDocs(tx, schema.erpWorkOrders, store.workOrders, baseline?.workOrders)
    await syncLots(tx, schema.erpFinishedLots, store.finishedLots, baseline?.finishedLots)
    await syncDocs(tx, schema.erpCrmAccounts, store.accounts, baseline?.accounts)
    await syncDocs(tx, schema.erpContacts, store.contacts, baseline?.contacts)
    await syncDocs(tx, schema.erpLeads, store.leads, baseline?.leads)
    await syncDocs(tx, schema.erpOpportunities, store.opportunities, baseline?.opportunities)
    await syncDocs(tx, schema.erpActivities, store.activities, baseline?.activities)
    await syncDocs(tx, schema.erpCampaigns, store.campaigns, baseline?.campaigns)
    await syncDocs(tx, schema.erpSalesOrders, store.salesOrders, baseline?.salesOrders)
    await syncDocs(tx, schema.erpShipments, store.shipments, baseline?.shipments)
    await syncDocs(tx, schema.erpInvoices, store.invoices, baseline?.invoices)
    await syncDocs(tx, schema.erpAssets, store.assets, baseline?.assets)
    await syncDocs(tx, schema.erpMaintenanceWos, store.maintenanceWos, baseline?.maintenanceWos)
    await syncDocs(tx, schema.erpEmployees, store.employees, baseline?.employees)
    await syncDocs(tx, schema.erpAttendanceExceptions, store.attendanceExceptions, baseline?.attendanceExceptions)
    await syncDocs(tx, schema.erpHrJobs, store.hrJobs || [], baseline?.hrJobs)
    await syncDocs(tx, schema.erpHrLeave, store.hrLeaveRequests || [], baseline?.hrLeaveRequests)
    await syncDocs(tx, schema.erpHrAttendance, store.hrAttendance || [], baseline?.hrAttendance)
    await syncDocs(tx, schema.erpDayCloseTemplates, store.dayCloseTemplates || [], baseline?.dayCloseTemplates)
    await syncDayCloseSessions(tx, store.dayCloseSessions || [], baseline?.dayCloseSessions)
    await syncDocs(tx, schema.erpActions, store.actions, baseline?.actions)
    await syncDocs(tx, schema.erpMetrics, store.metrics, baseline?.metrics)

    const previousJournal = new Map((baseline?.journal ?? []).map((event) => [event.id, event]))
    const nextJournalIds = new Set(store.journal.map((event) => event.id))
    const removedJournal = [...previousJournal.keys()].filter((id) => !nextJournalIds.has(id))
    if (removedJournal.length) {
      await tx.delete(schema.journalEvents).where(inArray(schema.journalEvents.id, removedJournal))
    }
    for (const event of store.journal) {
      const prior = previousJournal.get(event.id)
      if (!prior) {
        await tx.insert(schema.journalEvents).values(journalRow(event))
      } else if (!sameJson(prior, event)) {
        await tx.update(schema.journalEvents).set(journalRow(event)).where(eq(schema.journalEvents.id, event.id))
      }
    }

    const previousIdem = baseline?.idempotency ?? {}
    const removedIdem = Object.keys(previousIdem).filter((key) => !(key in store.idempotency))
    if (removedIdem.length) {
      await tx.delete(schema.erpIdempotency).where(inArray(schema.erpIdempotency.key, removedIdem))
    }
    for (const [key, sourceId] of Object.entries(store.idempotency)) {
      if (previousIdem[key] === sourceId) continue
      await tx
        .insert(schema.erpIdempotency)
        .values({ key, sourceId })
        .onConflictDoUpdate({
          target: schema.erpIdempotency.key,
          set: { sourceId },
        })
    }

    const previousMembers = new Map(
      (baseline?.users ?? []).map((user) => [
        `mem-${user.id}`,
        { id: `mem-${user.id}`, userId: user.id, role: user.role, facilityId: user.facilityId },
      ]),
    )
    const nextMemberIds = new Set(store.users.map((user) => `mem-${user.id}`))
    const removedMembers = [...previousMembers.keys()].filter((id) => !nextMemberIds.has(id))
    if (removedMembers.length) {
      await tx.delete(schema.memberships).where(inArray(schema.memberships.id, removedMembers))
    }
    for (const user of store.users) {
      const id = `mem-${user.id}`
      const next = { id, userId: user.id, role: user.role, facilityId: user.facilityId }
      const prior = previousMembers.get(id)
      if (!prior) {
        await tx.insert(schema.memberships).values(next)
      } else if (!sameJson(prior, next)) {
        await tx.update(schema.memberships).set(next).where(eq(schema.memberships.id, id))
      }
    }

    if (!previous) {
      const meta = await tx
        .select()
        .from(schema.erpMeta)
        .where(eq(schema.erpMeta.key, ERP_SEED_META_KEY))
        .limit(1)
      if (!meta[0] || meta[0].value !== SEED_VERSION) {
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
      }
    }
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
