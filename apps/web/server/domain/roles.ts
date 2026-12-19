import { ROUTE_PERMISSIONS, permissionForPath } from '../../lib/rbac'
import type { PermissionDef, RoleDefinition } from './types'

export { ROUTE_PERMISSIONS, permissionForPath }

/** Catalog of grantable permissions, grouped by journey. */
export const PERMISSION_CATALOG: PermissionDef[] = [
  // Make & Trace
  { id: 'procurement.read', label: 'Procurement read', group: 'make', description: 'View requisitions, POs, trips' },
  { id: 'procurement.write', label: 'Procurement write', group: 'make', description: 'Create requisitions and trips' },
  { id: 'receiving.post', label: 'Receiving post', group: 'make', description: 'Post goods receipts' },
  { id: 'quality.read', label: 'Quality read', group: 'make', description: 'View inspections and QC queues' },
  { id: 'quality.disposition', label: 'Quality disposition', group: 'make', description: 'Accept / reject / hold lots' },
  { id: 'inventory.read', label: 'Inventory read', group: 'make', description: 'View tanks, lots, products' },
  { id: 'inventory.transfer', label: 'Inventory transfer', group: 'make', description: 'Move / transfer inventory' },
  { id: 'production.read', label: 'Production read', group: 'make', description: 'View work orders and definitions' },
  { id: 'production.release', label: 'Production release', group: 'make', description: 'Release / close production' },
  { id: 'production.execute', label: 'Production execute', group: 'make', description: 'Execute shop-floor steps' },
  { id: 'trace.read', label: 'Traceability read', group: 'make', description: 'Lot genealogy and recall' },
  // Sell & Settle
  { id: 'crm.read', label: 'CRM / orders read', group: 'sell', description: 'Accounts, pipeline, orders, AR views' },
  { id: 'crm.write', label: 'CRM write', group: 'sell', description: 'Leads, opportunities, activities' },
  { id: 'fulfillment.write', label: 'Fulfillment write', group: 'sell', description: 'Pick and dispatch' },
  { id: 'finance.post', label: 'Finance post', group: 'sell', description: 'Post payments and settlements' },
  // Run & Improve
  { id: 'maintenance.write', label: 'Maintenance write', group: 'run', description: 'Assets and maintenance WOs' },
  { id: 'workforce.write', label: 'Workforce write', group: 'run', description: 'People and attendance' },
  { id: 'hr.read', label: 'HR read', group: 'run', description: 'People, jobs, attendance, leave' },
  { id: 'hr.write', label: 'HR write', group: 'run', description: 'Create and update HR records' },
  { id: 'hr.leave.approve', label: 'HR leave approve', group: 'run', description: 'Approve or reject leave' },
  { id: 'hr.payroll.read', label: 'HR payroll read', group: 'run', description: 'View payroll and PII' },
  { id: 'hr.payroll.write', label: 'HR payroll write', group: 'run', description: 'Update payroll and PII' },
  { id: 'analytics.read', label: 'Analytics read', group: 'run', description: 'Dashboards, reports, actions' },
  // Admin
  { id: 'admin.*', label: 'Administration', group: 'admin', description: 'People, roles, config, audit' },
  // CMS
  { id: 'cms.read', label: 'CMS read', group: 'cms', description: 'View publishing workbench' },
  { id: 'cms.write', label: 'CMS write', group: 'cms', description: 'Edit marketing content and media' },
  { id: 'cms.publish', label: 'CMS publish', group: 'cms', description: 'Preview, publish, and unpublish snapshots' },
]

export const PERMISSION_IDS = PERMISSION_CATALOG.map((p) => p.id)

const ALL_MAKE = PERMISSION_CATALOG.filter((p) => p.group === 'make').map((p) => p.id)
const ALL_SELL = PERMISSION_CATALOG.filter((p) => p.group === 'sell').map((p) => p.id)
const ALL_RUN = PERMISSION_CATALOG.filter((p) => p.group === 'run').map((p) => p.id)

/** Seed role definitions — source of truth for demo RBAC. */
export function createSeedRoles(): RoleDefinition[] {
  return [
    {
      id: 'admin',
      label: 'Administrator',
      description: 'Full tenant control across Make, Sell, Run, and Admin.',
      permissions: ['admin.*'],
      active: true,
      system: true,
    },
    {
      id: 'gm',
      label: 'General Manager',
      description: 'Cross-journey read visibility and analytics.',
      permissions: [
        'procurement.read',
        'quality.read',
        'inventory.read',
        'production.read',
        'trace.read',
        'crm.read',
        'analytics.read',
      ],
      active: true,
      system: true,
    },
    {
      id: 'procurement',
      label: 'Procurement',
      description: 'Plan and place inbound supply.',
      permissions: ['procurement.read', 'procurement.write'],
      active: true,
      system: true,
    },
    {
      id: 'logistics',
      label: 'Logistics',
      description: 'Inbound trip visibility.',
      permissions: ['procurement.read'],
      active: true,
      system: true,
    },
    {
      id: 'receiving',
      label: 'Receiving',
      description: 'Dock receipt posting.',
      permissions: ['procurement.read', 'receiving.post'],
      active: true,
      system: true,
    },
    {
      id: 'warehouse',
      label: 'Warehouse',
      description: 'Inventory, receiving support, and fulfillment.',
      permissions: [
        'procurement.read',
        'receiving.post',
        'inventory.read',
        'inventory.transfer',
        'fulfillment.write',
        'crm.read',
      ],
      active: true,
      system: true,
    },
    {
      id: 'production_manager',
      label: 'Production Manager',
      description: 'Production planning, release, and plant support.',
      permissions: [
        'quality.read',
        'inventory.read',
        'inventory.transfer',
        'production.read',
        'production.release',
        'production.execute',
        'maintenance.write',
        'analytics.read',
      ],
      active: true,
      system: true,
    },
    {
      id: 'operator',
      label: 'Production Operator',
      description: 'Shop-floor execution.',
      permissions: ['production.read', 'production.execute'],
      active: true,
      system: true,
    },
    {
      id: 'chemist',
      label: 'Chemist',
      description: 'Lab and traceability read.',
      permissions: ['quality.read', 'trace.read'],
      active: true,
      system: true,
    },
    {
      id: 'quality_manager',
      label: 'Quality Manager',
      description: 'QC disposition and quality oversight.',
      permissions: [
        'quality.read',
        'quality.disposition',
        'production.read',
        'trace.read',
        'analytics.read',
      ],
      active: true,
      system: true,
    },
    {
      id: 'sales',
      label: 'Sales',
      description: 'CRM and commercial pipeline.',
      permissions: ['crm.read', 'crm.write', 'analytics.read'],
      active: true,
      system: true,
    },
    {
      id: 'dispatch',
      label: 'Dispatch',
      description: 'Order visibility and outbound fulfillment.',
      permissions: ['crm.read', 'fulfillment.write'],
      active: true,
      system: true,
    },
    {
      id: 'finance',
      label: 'Finance',
      description: 'AR, payments, and spend visibility.',
      permissions: ['procurement.read', 'crm.read', 'finance.post', 'analytics.read'],
      active: true,
      system: true,
    },
    {
      id: 'hr',
      label: 'Human Resources',
      description: 'Workforce administration.',
      permissions: ['workforce.write', 'hr.read', 'hr.write', 'hr.leave.approve', 'hr.payroll.read', 'hr.payroll.write'],
      active: true,
      system: true,
    },
    {
      id: 'maintenance',
      label: 'Maintenance',
      description: 'Assets and maintenance work orders.',
      permissions: ['maintenance.write'],
      active: true,
      system: true,
    },
    {
      id: 'cms_editor',
      label: 'CMS Editor',
      description: 'Marketing content and publishing only.',
      permissions: ['cms.read', 'cms.write', 'cms.publish'],
      active: true,
      system: true,
    },
  ]
}

export function slugifyRoleId(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

export function validateRoles(roles: RoleDefinition[]): string | null {
  if (!roles.length) return 'At least one role is required'
  const ids = new Set<string>()
  for (const role of roles) {
    if (!role.id?.trim()) return 'Each role needs an id'
    if (!role.label?.trim()) return `Role ${role.id} needs a label`
    if (ids.has(role.id)) return `Duplicate role id: ${role.id}`
    ids.add(role.id)
    for (const perm of role.permissions) {
      if (!PERMISSION_IDS.includes(perm)) return `Unknown permission “${perm}” on role ${role.id}`
    }
  }
  const adminCapable = roles.some((r) => r.active && r.permissions.includes('admin.*'))
  if (!adminCapable) return 'At least one active role must include admin.*'
  return null
}

/** Exported for tests — full journey permission sets. */
export const JOURNEY_PERMISSION_SETS = { ALL_MAKE, ALL_SELL, ALL_RUN }
