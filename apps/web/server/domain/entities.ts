import { z, ZodError } from 'zod'
import type { ErpStore } from './types'
import { newId, postEvent } from '../utils/posting'
import type { User } from './types'
import { assertWineProductAttrs, productCreateSchema, productPatchSchema } from './product-schema'

function parseOr400<T>(schema: z.ZodType<T>, raw: unknown): T {
  try {
    return schema.parse(raw)
  } catch (error) {
    if (error instanceof ZodError) {
      throw createError({
        statusCode: 400,
        statusMessage: error.issues[0]?.message || 'Invalid payload',
      })
    }
    throw error
  }
}

export type EntityResource =
  | 'products'
  | 'suppliers'
  | 'accounts'
  | 'contacts'
  | 'leads'
  | 'campaigns'
  | 'assets'
  | 'maintenanceWos'
  | 'employees'
  | 'purchaseOrders'

type FieldDef = {
  key: string
  label: string
  type: 'text' | 'number' | 'select'
  required?: boolean
  options?: { value: string; label: string }[]
}

type ResourceDef = {
  key: EntityResource
  label: string
  collection: keyof ErpStore
  readPermission: string
  writePermission: string
  idPrefix: string
  fields: FieldDef[]
  searchKeys: string[]
  createSchema: z.ZodTypeAny
  patchSchema: z.ZodTypeAny
  buildCreate: (body: Record<string, unknown>, user: User, store: ErpStore) => Record<string, unknown>
}

const productCreate = productCreateSchema

const supplierCreate = z.object({
  name: z.string().min(1),
  terms: z.string().default('Net 30'),
  leadDays: z.number().int().nonnegative().default(7),
  status: z.string().default('Active'),
})

const accountCreate = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  region: z.string().min(1),
  creditLimit: z.number().nonnegative().default(0),
  terms: z.string().default('Net 30'),
  tags: z.array(z.string()).default([]),
  status: z.string().default('Active'),
})

const contactCreate = z.object({
  accountId: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  role: z.string().default('Buyer'),
  phone: z.string().optional(),
})

const leadCreate = z.object({
  name: z.string().min(1),
  company: z.string().min(1),
  email: z.string().email(),
  status: z.string().default('New'),
  source: z.string().default('Inbound'),
})

const campaignCreate = z.object({
  name: z.string().min(1),
  status: z.string().default('Active'),
  channel: z.string().default('Email'),
  memberCount: z.number().int().nonnegative().default(0),
  responses: z.number().int().nonnegative().default(0),
})

const assetCreate = z.object({
  name: z.string().min(1),
  status: z.string().default('Available'),
  location: z.string().default('Plant floor'),
})

const mwoCreate = z.object({
  assetId: z.string().min(1),
  title: z.string().min(1),
  status: z.string().default('Open'),
  priority: z.enum(['High', 'Medium', 'Low']).default('Medium'),
})

const employeeCreate = z.object({
  name: z.string().min(1),
  department: z.string().min(1),
  shift: z.string().default('Day'),
})

const poCreate = z.object({
  supplierId: z.string().min(1),
  productId: z.string().min(1),
  plannedQty: z.number().positive(),
  uom: z.string().min(1),
  unitCost: z.number().nonnegative().optional(),
  status: z.string().default('Open'),
})

export const ENTITY_RESOURCES: Record<EntityResource, ResourceDef> = {
  products: {
    key: 'products',
    label: 'Product',
    collection: 'products',
    readPermission: 'inventory.read',
    writePermission: 'inventory.transfer',
    idPrefix: 'PRD',
    searchKeys: ['sku', 'name', 'barcode', 'id', 'brand'],
    fields: [
      { key: 'sku', label: 'SKU', type: 'text', required: true },
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'family', label: 'Category', type: 'text', required: true },
      {
        key: 'itemType',
        label: 'Item type',
        type: 'select',
        required: true,
        options: [
          { value: 'finished_good', label: 'Finished good' },
          { value: 'raw_material', label: 'Raw material' },
          { value: 'packaging', label: 'Packaging' },
        ],
      },
      { key: 'uom', label: 'UoM', type: 'text', required: true },
      { key: 'unitCost', label: 'Unit cost (TZS)', type: 'number' },
      { key: 'fillMl', label: 'Fill (ml)', type: 'number' },
      { key: 'brand', label: 'Brand', type: 'text' },
      { key: 'vintage', label: 'Vintage', type: 'text' },
      { key: 'origin', label: 'Origin', type: 'text' },
      { key: 'abv', label: 'ABV', type: 'number' },
      { key: 'barcode', label: 'Barcode', type: 'text' },
      { key: 'status', label: 'Status', type: 'text' },
    ],
    createSchema: productCreate,
    patchSchema: productPatchSchema,
    buildCreate: (body) => ({
      ...body,
      version: 1,
      status: body.status || 'draft',
    }),
  },
  suppliers: {
    key: 'suppliers',
    label: 'Supplier',
    collection: 'suppliers',
    readPermission: 'procurement.read',
    writePermission: 'procurement.write',
    idPrefix: 'SUP',
    searchKeys: ['name', 'id', 'terms'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'terms', label: 'Terms', type: 'text' },
      { key: 'leadDays', label: 'Lead days', type: 'number' },
      { key: 'status', label: 'Status', type: 'text' },
    ],
    createSchema: supplierCreate,
    patchSchema: supplierCreate.partial(),
    buildCreate: (body) => body,
  },
  accounts: {
    key: 'accounts',
    label: 'Account',
    collection: 'accounts',
    readPermission: 'crm.read',
    writePermission: 'crm.write',
    idPrefix: 'ACC',
    searchKeys: ['name', 'id', 'region', 'type'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'type', label: 'Type', type: 'text', required: true },
      { key: 'region', label: 'Region', type: 'text', required: true },
      { key: 'creditLimit', label: 'Credit limit', type: 'number' },
      { key: 'terms', label: 'Terms', type: 'text' },
      { key: 'status', label: 'Status', type: 'text' },
    ],
    createSchema: accountCreate,
    patchSchema: accountCreate.partial(),
    buildCreate: (body, user) => ({
      ...body,
      ownerId: user.id,
      tags: Array.isArray(body.tags) ? body.tags : [],
    }),
  },
  contacts: {
    key: 'contacts',
    label: 'Contact',
    collection: 'contacts',
    readPermission: 'crm.read',
    writePermission: 'crm.write',
    idPrefix: 'CON',
    searchKeys: ['name', 'email', 'id'],
    fields: [
      { key: 'accountId', label: 'Account ID', type: 'text', required: true },
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'email', label: 'Email', type: 'text', required: true },
      { key: 'role', label: 'Role', type: 'text' },
      { key: 'phone', label: 'Phone', type: 'text' },
    ],
    createSchema: contactCreate,
    patchSchema: contactCreate.partial(),
    buildCreate: (body) => body,
  },
  leads: {
    key: 'leads',
    label: 'Lead',
    collection: 'leads',
    readPermission: 'crm.read',
    writePermission: 'crm.write',
    idPrefix: 'LED',
    searchKeys: ['name', 'company', 'email', 'id'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'company', label: 'Company', type: 'text', required: true },
      { key: 'email', label: 'Email', type: 'text', required: true },
      { key: 'source', label: 'Source', type: 'text' },
      { key: 'status', label: 'Status', type: 'text' },
    ],
    createSchema: leadCreate,
    patchSchema: leadCreate.partial(),
    buildCreate: (body, user) => ({
      ...body,
      ownerId: user.id,
    }),
  },
  campaigns: {
    key: 'campaigns',
    label: 'Campaign',
    collection: 'campaigns',
    readPermission: 'crm.read',
    writePermission: 'crm.write',
    idPrefix: 'CMP',
    searchKeys: ['name', 'channel', 'id'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'channel', label: 'Channel', type: 'text' },
      { key: 'status', label: 'Status', type: 'text' },
      { key: 'memberCount', label: 'Members', type: 'number' },
      { key: 'responses', label: 'Responses', type: 'number' },
    ],
    createSchema: campaignCreate,
    patchSchema: campaignCreate.partial(),
    buildCreate: (body) => body,
  },
  assets: {
    key: 'assets',
    label: 'Asset',
    collection: 'assets',
    readPermission: 'maintenance.write',
    writePermission: 'maintenance.write',
    idPrefix: 'AST',
    searchKeys: ['name', 'location', 'id'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'status', label: 'Status', type: 'text' },
    ],
    createSchema: assetCreate,
    patchSchema: assetCreate.partial(),
    buildCreate: (body) => body,
  },
  maintenanceWos: {
    key: 'maintenanceWos',
    label: 'Maintenance WO',
    collection: 'maintenanceWos',
    readPermission: 'maintenance.write',
    writePermission: 'maintenance.write',
    idPrefix: 'MWO',
    searchKeys: ['title', 'assetId', 'id'],
    fields: [
      { key: 'assetId', label: 'Asset ID', type: 'text', required: true },
      { key: 'title', label: 'Title', type: 'text', required: true },
      {
        key: 'priority',
        label: 'Priority',
        type: 'select',
        options: [
          { value: 'High', label: 'High' },
          { value: 'Medium', label: 'Medium' },
          { value: 'Low', label: 'Low' },
        ],
      },
      { key: 'status', label: 'Status', type: 'text' },
    ],
    createSchema: mwoCreate,
    patchSchema: mwoCreate.partial(),
    buildCreate: (body) => body,
  },
  employees: {
    key: 'employees',
    label: 'Employee',
    collection: 'employees',
    readPermission: 'workforce.write',
    writePermission: 'workforce.write',
    idPrefix: 'EMP',
    searchKeys: ['name', 'department', 'id'],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'department', label: 'Department', type: 'text', required: true },
      { key: 'shift', label: 'Shift', type: 'text' },
    ],
    createSchema: employeeCreate,
    patchSchema: employeeCreate.partial(),
    buildCreate: (body) => body,
  },
  purchaseOrders: {
    key: 'purchaseOrders',
    label: 'Purchase order',
    collection: 'purchaseOrders',
    readPermission: 'procurement.read',
    writePermission: 'procurement.write',
    idPrefix: 'PO',
    searchKeys: ['id', 'supplierId', 'productId', 'status'],
    fields: [
      { key: 'supplierId', label: 'Supplier ID', type: 'text', required: true },
      { key: 'productId', label: 'Product ID', type: 'text', required: true },
      { key: 'plannedQty', label: 'Planned qty', type: 'number', required: true },
      { key: 'uom', label: 'UoM', type: 'text', required: true },
      { key: 'unitCost', label: 'Unit cost', type: 'number' },
      { key: 'status', label: 'Status', type: 'text' },
    ],
    createSchema: poCreate,
    patchSchema: poCreate.partial(),
    buildCreate: (body) => ({
      ...body,
      createdAt: new Date().toISOString(),
    }),
  },
}

export function resolveResource(name: string): ResourceDef {
  const key = name as EntityResource
  const def = ENTITY_RESOURCES[key]
  if (!def) {
    throw createError({ statusCode: 404, statusMessage: `Unknown entity resource: ${name}` })
  }
  return def
}

export function listEntities(store: ErpStore, resource: EntityResource) {
  const def = ENTITY_RESOURCES[resource]
  return store[def.collection] as Array<Record<string, unknown> & { id: string }>
}

export function createEntity(
  store: ErpStore,
  resource: EntityResource,
  raw: unknown,
  user: User,
) {
  const def = ENTITY_RESOURCES[resource]
  const body = parseOr400(def.createSchema, raw) as Record<string, unknown>
  if (resource === 'contacts') {
    const accountId = String(body.accountId)
    if (!store.accounts.find((a) => a.id === accountId)) {
      throw createError({ statusCode: 400, statusMessage: 'Account not found' })
    }
  }
  if (resource === 'maintenanceWos') {
    const assetId = String(body.assetId)
    if (!store.assets.find((a) => a.id === assetId)) {
      throw createError({ statusCode: 400, statusMessage: 'Asset not found' })
    }
  }
  if (resource === 'purchaseOrders') {
    if (!store.suppliers.find((s) => s.id === body.supplierId)) {
      throw createError({ statusCode: 400, statusMessage: 'Supplier not found' })
    }
    if (!store.products.find((p) => p.id === body.productId)) {
      throw createError({ statusCode: 400, statusMessage: 'Product not found' })
    }
  }

  const entity = {
    id: newId(def.idPrefix),
    ...def.buildCreate(body, user, store),
  } as Record<string, unknown> & { id: string }

  const list = listEntities(store, resource)
  list.push(entity)

  postEvent(user, {
    type: 'EntityCreated',
    sourceType: def.label,
    sourceId: entity.id,
    payload: { resource, id: entity.id },
  })

  return entity
}

export function updateEntity(
  store: ErpStore,
  resource: EntityResource,
  id: string,
  raw: unknown,
  user: User,
) {
  const def = ENTITY_RESOURCES[resource]
  const patch = parseOr400(def.patchSchema, raw) as Record<string, unknown>
  const list = listEntities(store, resource)
  const idx = list.findIndex((row) => row.id === id)
  if (idx < 0) throw createError({ statusCode: 404, statusMessage: `${def.label} not found` })

  const next = { ...list[idx], ...patch, id }
  if (resource === 'products') {
    assertWineProductAttrs(next as {
      family?: string
      itemType?: string
      fillMl?: number
      brand?: string
      vintage?: string
      origin?: string
      abv?: number
      status?: string
    })
  }
  list[idx] = next

  postEvent(user, {
    type: 'EntityUpdated',
    sourceType: def.label,
    sourceId: id,
    payload: { resource, id, keys: Object.keys(patch) },
  })

  return next
}

export function deleteEntity(
  store: ErpStore,
  resource: EntityResource,
  id: string,
  user: User,
) {
  const def = ENTITY_RESOURCES[resource]
  const list = listEntities(store, resource)
  const idx = list.findIndex((row) => row.id === id)
  if (idx < 0) throw createError({ statusCode: 404, statusMessage: `${def.label} not found` })
  const [removed] = list.splice(idx, 1)

  postEvent(user, {
    type: 'EntityDeleted',
    sourceType: def.label,
    sourceId: id,
    payload: { resource, id },
  })

  return removed
}

export function entityMeta() {
  return Object.values(ENTITY_RESOURCES).map((r) => ({
    key: r.key,
    label: r.label,
    readPermission: r.readPermission,
    writePermission: r.writePermission,
    fields: r.fields,
  }))
}
