import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'admin.*')
  const store = useStore()

  return {
    kpis: [
      { label: 'Users', value: store.users.length, href: '/admin/people' },
      { label: 'Facilities', value: store.facilities.length, href: '/admin/organization' },
      { label: 'Journal events', value: store.journal.length, href: '/admin/audit' },
      { label: 'Roles modeled', value: store.roles.length, href: '/admin/roles' },
    ],
    users: store.users.map(({ password: _p, ...u }) => u),
    roles: store.roles,
    facilities: store.facilities,
    recentAudit: store.journal.slice(0, 20),
  }
})