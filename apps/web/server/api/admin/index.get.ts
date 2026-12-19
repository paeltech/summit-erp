import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { inRange, parseDashboardFilters } from '../../domain/filters'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'admin.*')
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  const journal = store.journal.filter((row) => inRange(row.at, filters.range))

  return {
    kpis: [
      { label: 'Users', value: store.users.length, href: '/admin/people' },
      { label: 'Facilities', value: store.facilities.length, href: '/admin/organization' },
      { label: 'Journal events', value: journal.length, href: '/admin/audit' },
      { label: 'Roles modeled', value: store.roles.length, href: '/admin/roles' },
    ],
    users: store.users.map(({ password: _p, ...u }) => u),
    roles: store.roles,
    facilities: store.facilities,
    recentAudit: journal.slice(0, 20).map((row) => ({ ...row, date: row.at })),
  }
})
