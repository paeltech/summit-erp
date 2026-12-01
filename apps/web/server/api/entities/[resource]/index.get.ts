import { listEntities, resolveResource } from '../../../domain/entities'
import { matchesSearch, matchesStatus, parseDashboardFilters } from '../../../domain/filters'
import { assertCan } from '../../../domain/permissions'
import { useStore } from '../../../domain/store'
import { requireUser } from '../../../utils/session'

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const resourceName = getRouterParam(event, 'resource') || ''
  const def = resolveResource(resourceName)
  assertCan(user.role, def.readPermission)

  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)
  let rows = listEntities(store, def.key)

  if (filters.q) {
    rows = rows.filter((row) =>
      matchesSearch(
        def.searchKeys.map((k) => (row[k] == null ? '' : String(row[k]))),
        filters.q,
      ),
    )
  }
  if (filters.status !== 'all') {
    rows = rows.filter((row) => matchesStatus(row.status == null ? undefined : String(row.status), filters.status))
  }

  return {
    resource: def.key,
    label: def.label,
    filters,
    fields: def.fields,
    writePermission: def.writePermission,
    rows,
  }
})
