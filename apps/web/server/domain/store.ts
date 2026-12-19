import { loadErpStoreFromDb, saveErpStoreToDb, seedErpStoreToDb } from '../db/repository'
import { receiptDate } from './dates'
import { productIdForTrip, resolveItemUom } from './measure'
import { getDb, isDemoMode } from '../utils/db'
import { createSeedRoles } from './roles'
import { createSeedStore, SEED_VERSION } from './seed'
import type { ErpStore } from './types'

const g = globalThis as typeof globalThis & {
  __summitStore?: ErpStore
  __summitPersistedStore?: ErpStore
  __summitSeedVersion?: string
  __summitStoreMode?: 'demo' | 'postgres'
  __summitStoreLoad?: Promise<ErpStore>
  __summitStoreDirty?: boolean
}

function snapshotStore(store: ErpStore): ErpStore {
  return structuredClone(store)
}

function mergeMissingSeedAccess(store: ErpStore) {
  const seed = createSeedStore()
  let changed = false
  for (const role of createSeedRoles()) {
    const existing = store.roles.find((row) => row.id === role.id)
    if (!existing) {
      store.roles.push(role)
      changed = true
    } else if (role.system && role.id === 'hr') {
      for (const permission of role.permissions) {
        if (!existing.permissions.includes(permission)) {
          existing.permissions.push(permission)
          changed = true
        }
      }
    }
  }
  store.hrJobs ||= []
  store.hrLeaveRequests ||= []
  store.hrAttendance ||= []
  store.dayCloseTemplates ||= []
  store.dayCloseSessions ||= []
  if (!store.dayCloseTemplates.length) {
    store.dayCloseTemplates.push(...seed.dayCloseTemplates)
    changed = true
  }
  for (const template of seed.dayCloseTemplates) {
    if (!store.dayCloseTemplates.some((row) => row.id === template.id)) {
      store.dayCloseTemplates.push(template)
      changed = true
    }
  }
  if (!store.dayCloseSessions.length && seed.dayCloseSessions.length) {
    store.dayCloseSessions.push(...seed.dayCloseSessions)
    changed = true
  }
  for (const employee of seed.employees) {
    const existing = store.employees.find((row) => row.id === employee.id)
    if (!existing) {
      store.employees.push(employee)
      changed = true
      continue
    }
    if (employee.linkedUserId && !existing.linkedUserId) {
      existing.linkedUserId = employee.linkedUserId
      existing.attendanceOnly = false
      changed = true
    }
    if (employee.jobId && !existing.jobId) {
      existing.jobId = employee.jobId
      changed = true
    }
    if (employee.dayBoundary && !existing.dayBoundary) {
      existing.dayBoundary = employee.dayBoundary
      changed = true
    }
    if (employee.closesDays !== undefined && existing.closesDays === undefined) {
      existing.closesDays = employee.closesDays
      changed = true
    }
    if (employee.attendanceOnly !== undefined && existing.attendanceOnly === undefined) {
      existing.attendanceOnly = employee.attendanceOnly
      changed = true
    }
    if (employee.payroll && !existing.payroll) {
      existing.payroll = employee.payroll
      changed = true
    }
  }
  if (!store.employees.some((row) => !row.linkedUserId && row.attendanceOnly)) {
    const unlinked = seed.employees.find((row) => row.attendanceOnly && !row.linkedUserId)
    if (unlinked && !store.employees.some((row) => row.id === unlinked.id)) {
      store.employees.push(unlinked)
      changed = true
    } else {
      const existingUnlinked = store.employees.find((row) => !row.linkedUserId)
      if (existingUnlinked) {
        existingUnlinked.attendanceOnly = true
        existingUnlinked.closesDays = false
        changed = true
      }
    }
  }
  for (const job of seed.hrJobs) {
    if (!store.hrJobs.some((row) => row.id === job.id)) {
      store.hrJobs.push(job)
      changed = true
    }
  }
  for (const leave of seed.hrLeaveRequests) {
    if (!store.hrLeaveRequests.some((row) => row.id === leave.id)) {
      store.hrLeaveRequests.push(leave)
      changed = true
    }
  }
  for (const attendance of seed.hrAttendance) {
    if (!store.hrAttendance.some((row) => row.id === attendance.id)) {
      store.hrAttendance.push(attendance)
      changed = true
    }
  }
  for (const user of seed.users) {
    if (!store.users.some((row) => row.email.toLowerCase() === user.email.toLowerCase())) {
      store.users.push(user)
      changed = true
    }
  }
  for (const lead of seed.leads.filter((row) => row.source === 'website')) {
    if (!store.leads.some((row) => row.id === lead.id || row.email.toLowerCase() === lead.email.toLowerCase())) {
      store.leads.push(lead)
      changed = true
    }
  }
  for (const product of store.products) {
    if (product.uom) continue
    const seeded = seed.products.find((row) => row.id === product.id)
    if (seeded?.uom) {
      product.uom = seeded.uom
      changed = true
    }
  }
  for (const row of store.requisitions) {
    if (!row.uom) {
      const uom = resolveItemUom(store, row.productId)
      if (uom) {
        row.uom = uom
        changed = true
      }
    }
    for (const line of row.lines || []) {
      if (!line.uom) {
        const uom = resolveItemUom(store, line.productId)
        if (uom) {
          line.uom = uom
          changed = true
        }
      }
    }
  }
  for (const row of store.purchaseOrders) {
    if (!row.uom) {
      const uom = resolveItemUom(store, row.productId)
      if (uom) {
        row.uom = uom
        changed = true
      }
    }
    for (const line of row.lines || []) {
      if (!line.uom) {
        const uom = resolveItemUom(store, line.productId)
        if (uom) {
          line.uom = uom
          changed = true
        }
      }
    }
  }
  for (const row of store.trips) {
    if (!row.uom) {
      const po = store.purchaseOrders.find((item) => item.id === row.purchaseOrderId)
      const uom = resolveItemUom(store, po?.productId, po?.uom)
      if (uom) {
        row.uom = uom
        changed = true
      }
    }
  }
  for (const row of store.receipts) {
    if (!row.uom) {
      const trip = store.trips.find((item) => item.id === row.tripId)
      const uom = resolveItemUom(store, productIdForTrip(store, row.tripId), trip?.uom)
      if (uom) {
        row.uom = uom
        changed = true
      }
    }
    if (!row.postedAt) {
      const postedAt = receiptDate(store, row)
      if (postedAt) {
        row.postedAt = postedAt
        changed = true
      }
    }
  }
  return changed
}

function memorySeed(): ErpStore {
  g.__summitStore = createSeedStore()
  g.__summitPersistedStore = undefined
  g.__summitSeedVersion = SEED_VERSION
  g.__summitStoreMode = 'demo'
  g.__summitStoreDirty = false
  return g.__summitStore
}

/** Sync access to the in-process ErpStore cache. Call ensureStore() first on request paths. */
export function useStore(): ErpStore {
  if (g.__summitStore && g.__summitSeedVersion === SEED_VERSION) {
    return g.__summitStore
  }
  if (isDemoMode()) {
    return memorySeed()
  }
  // Layerbase mode: never invent an ephemeral store that looks durable.
  throw new Error('ErpStore not loaded — await ensureStore() before useStore() in Layerbase mode')
}

/** Reset to in-memory seed fixtures (tests / demo). Does not touch Postgres. */
export function resetStore() {
  g.__summitStoreLoad = undefined
  return memorySeed()
}

export function markStoreDirty() {
  g.__summitStoreDirty = true
}

export function isStoreDirty() {
  return g.__summitStoreDirty === true
}

/**
 * Ensure the ErpStore cache is populated.
 * - DEMO_MODE / no DB → in-memory seed (ephemeral)
 * - Layerbase → load from Postgres; seed idempotently if empty
 */
export async function ensureStore(): Promise<ErpStore> {
  if (isDemoMode()) {
    return useStore()
  }

  if (g.__summitStore && g.__summitSeedVersion === SEED_VERSION && g.__summitStoreMode === 'postgres') {
    return g.__summitStore
  }

  if (!g.__summitStoreLoad) {
    g.__summitStoreLoad = (async () => {
      let loaded = await loadErpStoreFromDb()
      if (!loaded) {
        await seedErpStoreToDb()
        loaded = await loadErpStoreFromDb()
      }
      if (!loaded) {
        const ce = (globalThis as { createError?: (input: { statusCode: number; statusMessage: string }) => Error }).createError
        const message = 'Failed to load ERP store from Layerbase'
        throw typeof ce === 'function' ? ce({ statusCode: 503, statusMessage: message }) : new Error(message)
      }
      const merged = mergeMissingSeedAccess(loaded)
      if (merged) await saveErpStoreToDb(loaded)
      g.__summitStore = loaded
      g.__summitPersistedStore = snapshotStore(loaded)
      g.__summitSeedVersion = SEED_VERSION
      g.__summitStoreMode = 'postgres'
      g.__summitStoreDirty = false
      return loaded
    })().finally(() => {
      g.__summitStoreLoad = undefined
    })
  }

  return g.__summitStoreLoad
}

/** Persist only changed rows to Postgres in one transaction (no-op in demo mode). */
export async function persistStore(store: ErpStore = useStore()): Promise<void> {
  if (isDemoMode()) {
    g.__summitStoreDirty = false
    return
  }
  await saveErpStoreToDb(store, getDb(), g.__summitPersistedStore)
  g.__summitStore = store
  g.__summitPersistedStore = snapshotStore(store)
  g.__summitSeedVersion = SEED_VERSION
  g.__summitStoreMode = 'postgres'
  g.__summitStoreDirty = false
}

/** Run a mutation against the store and persist when Layerbase mode is active. */
export async function withStoreMutation<T>(
  fn: (store: ErpStore) => T | Promise<T>,
): Promise<T> {
  const store = await ensureStore()
  const result = await fn(store)
  await persistStore(store)
  return result
}

/** Drop the in-process cache so the next ensureStore reloads from Postgres (tests / verification). */
export function clearStoreCache() {
  g.__summitStore = undefined
  g.__summitPersistedStore = undefined
  g.__summitSeedVersion = undefined
  g.__summitStoreMode = undefined
  g.__summitStoreLoad = undefined
  g.__summitStoreDirty = false
}
