export type NavLink = {
  label: string
  to: string
  permission?: string
}

export type NavSection = {
  label: string
  to: string
  permission?: string
  children?: NavLink[]
}

export type NavJourney = {
  name: string
  sections: NavSection[]
}

/** Left-rail hierarchy: journey → section → sub-pages. */
export const NAV_JOURNEYS: NavJourney[] = [
  {
    name: 'Close day',
    sections: [
      {
        label: 'Close day',
        to: '/day-close',
        children: [
          { label: 'My close', to: '/day-close' },
          { label: 'Review', to: '/day-close/review', permission: 'production.release' },
        ],
      },
    ],
  },
  {
    name: 'CMS',
    sections: [
      {
        label: 'Publishing',
        to: '/cms',
        permission: 'cms.read',
        children: [
          { label: 'Products', to: '/cms' },
        ],
      },
    ],
  },
  {
    name: 'Make & Trace',
    sections: [
      {
        label: 'Procurement',
        to: '/make-and-trace/procurement',
        permission: 'procurement.read',
        children: [
          { label: 'Overview', to: '/make-and-trace/procurement' },
          { label: 'Requisitions', to: '/make-and-trace/procurement/requisitions' },
          { label: 'Purchase orders', to: '/make-and-trace/procurement/purchase-orders' },
          { label: 'Inbound trips', to: '/make-and-trace/procurement/trips' },
          { label: 'Receive', to: '/make-and-trace/procurement/receive' },
          { label: 'Receipts', to: '/make-and-trace/procurement/receipts' },
          { label: 'Suppliers', to: '/make-and-trace/procurement/suppliers' },
        ],
      },
      {
        label: 'Quality',
        to: '/make-and-trace/quality',
        permission: 'quality.read',
        children: [
          { label: 'Workbench', to: '/make-and-trace/quality' },
          { label: 'Specs', to: '/make-and-trace/quality/specs' },
          { label: 'CAPA', to: '/make-and-trace/quality/capa' },
        ],
      },
      {
        label: 'Inventory',
        to: '/make-and-trace/inventory',
        permission: 'inventory.read',
        children: [
          { label: 'Tanks & stock', to: '/make-and-trace/inventory' },
          { label: 'Products', to: '/make-and-trace/inventory/products' },
          { label: 'Transfer', to: '/make-and-trace/inventory/transfer' },
          { label: 'Count', to: '/make-and-trace/inventory/count' },
        ],
      },
      {
        label: 'Production',
        to: '/make-and-trace/production',
        permission: 'production.read',
        children: [
          { label: 'Work orders', to: '/make-and-trace/production' },
          { label: 'Definitions', to: '/make-and-trace/production/definitions' },
          { label: 'Execute', to: '/make-and-trace/production/execute' },
        ],
      },
      {
        label: 'Traceability',
        to: '/make-and-trace/traceability',
        permission: 'trace.read',
        children: [
          { label: 'Explorer', to: '/make-and-trace/traceability' },
          { label: 'Recall', to: '/make-and-trace/traceability/recall' },
        ],
      },
    ],
  },
  {
    name: 'Sell & Settle',
    sections: [
      {
        label: 'CRM',
        to: '/sell-and-settle/crm',
        permission: 'crm.read',
        children: [
          { label: 'Overview', to: '/sell-and-settle/crm' },
          { label: 'Accounts', to: '/sell-and-settle/crm/accounts' },
          { label: 'Contacts', to: '/sell-and-settle/crm/contacts' },
          { label: 'Leads', to: '/sell-and-settle/crm/leads' },
          { label: 'Pipeline', to: '/sell-and-settle/crm/pipeline' },
          { label: 'Activities', to: '/sell-and-settle/crm/activities' },
          { label: 'Campaigns', to: '/sell-and-settle/crm/campaigns' },
          { label: 'Orders', to: '/sell-and-settle/crm/orders' },
          { label: 'Quotes', to: '/sell-and-settle/crm/quotes' },
        ],
      },
      {
        label: 'Fulfillment',
        to: '/sell-and-settle/fulfillment',
        permission: 'fulfillment.write',
        children: [
          { label: 'Control tower', to: '/sell-and-settle/fulfillment' },
          { label: 'Pick', to: '/sell-and-settle/fulfillment/pick' },
          { label: 'Dispatch', to: '/sell-and-settle/fulfillment/dispatch' },
        ],
      },
      {
        label: 'Finance',
        to: '/sell-and-settle/finance',
        permission: 'crm.read',
        children: [
          { label: 'Accounts receivable', to: '/sell-and-settle/finance' },
          { label: 'Payments', to: '/sell-and-settle/finance/payments' },
        ],
      },
    ],
  },
  {
    name: 'Run & Improve',
    sections: [
      {
        label: 'Maintenance',
        to: '/run-and-improve/maintenance',
        permission: 'maintenance.write',
        children: [
          { label: 'Overview', to: '/run-and-improve/maintenance' },
          { label: 'Assets', to: '/run-and-improve/maintenance/assets' },
          { label: 'Work orders', to: '/run-and-improve/maintenance/work-orders' },
        ],
      },
      {
        label: 'Workforce',
        to: '/run-and-improve/workforce',
        permission: 'workforce.write',
        children: [
          { label: 'Overview', to: '/run-and-improve/workforce' },
          { label: 'Employees', to: '/run-and-improve/workforce/employees' },
          { label: 'Exceptions', to: '/run-and-improve/workforce/exceptions' },
        ],
      },
      {
        label: 'HR',
        to: '/run-and-improve/hr',
        permission: 'hr.read',
        children: [
          { label: 'People', to: '/run-and-improve/hr' },
          { label: 'Jobs', to: '/run-and-improve/hr' },
          { label: 'Leave', to: '/run-and-improve/hr' },
        ],
      },
      {
        label: 'Analytics',
        to: '/run-and-improve/analytics',
        permission: 'analytics.read',
        children: [
          { label: 'Metrics', to: '/run-and-improve/analytics' },
          { label: 'Actions', to: '/run-and-improve/analytics/actions' },
          { label: 'Reports', to: '/run-and-improve/analytics/reports' },
        ],
      },
    ],
  },
]

export const ADMIN_SECTION: NavSection = {
  label: 'Administration',
  to: '/admin',
  permission: 'admin.*',
  children: [
    { label: 'Overview', to: '/admin' },
    { label: 'People', to: '/admin/people' },
    { label: 'Roles', to: '/admin/roles' },
    { label: 'Organization', to: '/admin/organization' },
    { label: 'Configuration', to: '/admin/configuration' },
    { label: 'Audit', to: '/admin/audit' },
  ],
}

export type Crumb = { label: string; to?: string }

function prettifySegment(seg: string) {
  if (/^[A-Z0-9]+-[A-Z0-9-]+$/i.test(seg)) return seg
  return seg
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function appendTrailing(crumbs: Crumb[], basePath: string, fullPath: string, entityLabel?: string) {
  const rest = fullPath.slice(basePath.length).replace(/^\//, '')
  if (!rest) {
    if (entityLabel) crumbs.push({ label: entityLabel })
    return
  }
  const parts = rest.split('/').filter(Boolean)
  parts.forEach((part, i) => {
    const isLast = i === parts.length - 1
    const to = `${basePath}/${parts.slice(0, i + 1).join('/')}`
    crumbs.push({
      label: isLast && entityLabel ? entityLabel : prettifySegment(part),
      to: isLast ? undefined : to,
    })
  })
}

/** Build journey → section → page → entity crumbs from the current path. */
export function crumbsForPath(path: string, entityLabel?: string): Crumb[] {
  const crumbs: Crumb[] = [{ label: 'Home', to: '/' }]

  if (path === '/' || path === '') return crumbs

  if (path.startsWith('/admin')) {
    crumbs.push({ label: 'Administration', to: '/admin' })
    const child = ADMIN_SECTION.children
      ?.filter((c) => c.to !== '/admin')
      .sort((a, b) => b.to.length - a.to.length)
      .find((c) => path === c.to || path.startsWith(c.to + '/'))
    if (child) {
      crumbs.push({ label: child.label, to: child.to })
      appendTrailing(crumbs, child.to, path, entityLabel)
    } else if (path !== '/admin') {
      appendTrailing(crumbs, '/admin', path, entityLabel)
    } else if (entityLabel) {
      crumbs.push({ label: entityLabel })
    }
    return crumbs
  }

  for (const journey of NAV_JOURNEYS) {
    for (const section of journey.sections) {
      if (path === section.to || path.startsWith(section.to + '/')) {
        crumbs.push({ label: journey.name })
        crumbs.push({ label: section.label, to: section.to })

        const child = section.children
          ?.filter((c) => c.to !== section.to)
          .sort((a, b) => b.to.length - a.to.length)
          .find((c) => path === c.to || path.startsWith(c.to + '/'))

        if (child) {
          crumbs.push({ label: child.label, to: child.to })
          appendTrailing(crumbs, child.to, path, entityLabel)
        } else {
          appendTrailing(crumbs, section.to, path, entityLabel)
        }
        return crumbs
      }
    }
  }

  return crumbs
}
