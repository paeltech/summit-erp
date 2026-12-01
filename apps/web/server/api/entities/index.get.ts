import { entityMeta } from '../../domain/entities'
import { requireUser } from '../../utils/session'

/** Catalog of CRUD-capable entity resources (fields + permissions). */
export default defineEventHandler(async (event) => {
  await requireUser(event)
  return { resources: entityMeta() }
})
