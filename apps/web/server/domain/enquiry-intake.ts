import { newId } from '../utils/posting'
import type { ErpStore, Lead } from './types'

export type EnquiryIntakeRow = {
  id: string
  source?: string
  payload: Record<string, unknown>
  leadId?: string | null
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function mapWebsiteEnquiryToLead(row: EnquiryIntakeRow): Lead {
  const email = String(row.payload.email || '').trim()
  if (!EMAIL_RE.test(email)) {
    throw new Error('Invalid email')
  }
  const name = String(row.payload.name || '').trim()
  if (!name) throw new Error('Name is required')
  const company = String(row.payload.company || name).trim() || name
  return {
    id: newId('LD'),
    name,
    company,
    email,
    status: 'New',
    ownerId: 'u-sales',
    source: 'website',
  }
}

/** Map unmapped website intake rows onto CRM leads. Invalid emails are skipped. */
export function applyEnquiryIntakeRows(store: ErpStore, rows: EnquiryIntakeRow[]) {
  const created: Lead[] = []
  for (const row of rows) {
    if (row.leadId) continue
    try {
      const lead = mapWebsiteEnquiryToLead(row)
      const existing = store.leads.find(
        (item) => item.email.toLowerCase() === lead.email.toLowerCase() && item.source === 'website',
      )
      if (existing) {
        row.leadId = existing.id
        continue
      }
      store.leads.push(lead)
      row.leadId = lead.id
      created.push(lead)
    } catch {
      // Invalid intake stays unmapped and never becomes a lead.
    }
  }
  return created
}
