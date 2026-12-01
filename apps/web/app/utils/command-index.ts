import { ADMIN_SECTION, NAV_JOURNEYS } from './nav'

export type CommandEntry = {
  id: string
  label: string
  path: string
  group: string
  keywords: string
  kind: 'page' | 'action'
}

/** Flatten nav into Tailor-style command palette entries. */
export function buildCommandIndex(): CommandEntry[] {
  const entries: CommandEntry[] = [
    {
      id: 'home',
      label: 'Home · Executive workspace',
      path: '/',
      group: 'Home',
      keywords: 'home executive dashboard priorities situations',
      kind: 'page',
    },
  ]

  for (const journey of NAV_JOURNEYS) {
    for (const section of journey.sections) {
      entries.push({
        id: section.to,
        label: section.label,
        path: section.to,
        group: journey.name,
        keywords: `${journey.name} ${section.label}`.toLowerCase(),
        kind: 'page',
      })
      for (const child of section.children || []) {
        entries.push({
          id: child.to,
          label: child.label,
          path: child.to,
          group: `${journey.name} · ${section.label}`,
          keywords: `${journey.name} ${section.label} ${child.label}`.toLowerCase(),
          kind: 'page',
        })
      }
    }
  }

  for (const child of ADMIN_SECTION.children || []) {
    entries.push({
      id: child.to,
      label: child.label,
      path: child.to,
      group: 'Administration',
      keywords: `admin ${child.label}`.toLowerCase(),
      kind: 'page',
    })
  }

  const actions: CommandEntry[] = [
    {
      id: 'act-new-req',
      label: 'New requisition',
      path: '/make-and-trace/procurement/requisitions/new',
      group: 'Suggested actions',
      keywords: 'create requisition buy procure',
      kind: 'action',
    },
    {
      id: 'act-receive',
      label: 'Receive delivery',
      path: '/make-and-trace/procurement/receive',
      group: 'Suggested actions',
      keywords: 'grn receive inbound weighbridge',
      kind: 'action',
    },
    {
      id: 'act-qc',
      label: 'Quality workbench',
      path: '/make-and-trace/quality',
      group: 'Suggested actions',
      keywords: 'qc hold disposition inspection',
      kind: 'action',
    },
    {
      id: 'act-pay',
      label: 'Record payment',
      path: '/sell-and-settle/finance/payments',
      group: 'Suggested actions',
      keywords: 'ar payment collect cash',
      kind: 'action',
    },
    {
      id: 'act-exceptions',
      label: 'Workforce exceptions',
      path: '/run-and-improve/workforce/exceptions',
      group: 'Suggested actions',
      keywords: 'attendance exception hr',
      kind: 'action',
    },
    {
      id: 'act-audit',
      label: 'Audit journal',
      path: '/admin/audit',
      group: 'Suggested actions',
      keywords: 'audit journal lineage events',
      kind: 'action',
    },
  ]

  return [...actions, ...entries]
}

/** Simple substring / token fuzzy match (Tailor-style keyboard jump). */
export function filterCommandEntries(entries: CommandEntry[], query: string): CommandEntry[] {
  const q = query.trim().toLowerCase()
  if (!q) {
    return [
      ...entries.filter((e) => e.kind === 'action').slice(0, 6),
      ...entries.filter((e) => e.kind === 'page').slice(0, 10),
    ]
  }
  const tokens = q.split(/\s+/).filter(Boolean)
  return entries
    .map((e) => {
      const hay = `${e.label} ${e.group} ${e.keywords} ${e.path}`.toLowerCase()
      const hit = tokens.every((t) => hay.includes(t))
      const score = hit
        ? tokens.reduce((s, t) => s + (e.label.toLowerCase().includes(t) ? 3 : 1), 0)
        : 0
      return { e, score }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.e.label.localeCompare(b.e.label))
    .map((r) => r.e)
    .slice(0, 20)
}
