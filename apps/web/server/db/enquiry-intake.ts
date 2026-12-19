import { eq, isNull } from 'drizzle-orm'
import { applyEnquiryIntakeRows, type EnquiryIntakeRow } from '../domain/enquiry-intake'
import { persistStore, useStore } from '../domain/store'
import { getDb, isDemoMode } from '../utils/db'
import { crmEnquiryIntake } from './schema/index'

export async function ingestWebsiteEnquiries() {
  if (isDemoMode()) return []
  const db = getDb()
  const rows = await db
    .select()
    .from(crmEnquiryIntake)
    .where(isNull(crmEnquiryIntake.leadId))

  const intake: EnquiryIntakeRow[] = rows.map((row) => ({
    id: row.id,
    source: row.source,
    payload: (row.payload || {}) as Record<string, unknown>,
    leadId: row.leadId,
  }))
  const store = useStore()
  const created = applyEnquiryIntakeRows(store, intake)
  if (created.length) await persistStore(store)

  for (const row of intake) {
    if (!row.leadId) continue
    await db.update(crmEnquiryIntake).set({ leadId: row.leadId }).where(eq(crmEnquiryIntake.id, row.id))
  }
  return created
}
