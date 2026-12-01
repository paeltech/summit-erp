/**
 * Integration adapters (R3). Each adapter is modular; unavailable devices fall back to manual capture.
 */

export type ScanEvent = {
  code: string
  scannedAt: string
  deviceId?: string
}

export type AttendanceDeviceEvent = {
  employeeExternalId: string
  at: string
  type: 'in' | 'out'
}

export type LabelPrintJob = {
  templateId: string
  payload: Record<string, string | number>
}

export interface ScannerAdapter {
  name: string
  parse(raw: string): ScanEvent
}

export interface AttendanceAdapter {
  name: string
  normalize(events: unknown[]): AttendanceDeviceEvent[]
}

export interface LabelPrinterAdapter {
  name: string
  enqueue(job: LabelPrintJob): Promise<{ accepted: boolean; jobId: string }>
}

export const barcodeScannerAdapter: ScannerAdapter = {
  name: 'generic-hid-keyboard',
  parse(raw) {
    return { code: raw.trim(), scannedAt: new Date().toISOString() }
  },
}

export const stubAttendanceAdapter: AttendanceAdapter = {
  name: 'stub-biometric-feed',
  normalize(events) {
    return events.map((e) => {
      const row = e as Record<string, string>
      return {
        employeeExternalId: String(row.employeeExternalId || row.empId || ''),
        at: String(row.at || new Date().toISOString()),
        type: row.type === 'out' ? 'out' : 'in',
      }
    })
  },
}

export const stubLabelPrinterAdapter: LabelPrinterAdapter = {
  name: 'stub-label-printer',
  async enqueue(job) {
    return { accepted: true, jobId: `PRINT-${Date.now()}`, ...{ template: job.templateId } }
  },
}

/** Offline drafts are never authoritative stock postings (NFR-009 / CORE-009). */
export type OfflineDraft = {
  id: string
  kind: string
  payload: Record<string, unknown>
  createdAt: string
  synced: boolean
}

const drafts: OfflineDraft[] = []

export function saveOfflineDraft(kind: string, payload: Record<string, unknown>) {
  const draft: OfflineDraft = {
    id: `DRAFT-${Date.now()}`,
    kind,
    payload,
    createdAt: new Date().toISOString(),
    synced: false,
  }
  drafts.unshift(draft)
  return draft
}

export function listOfflineDrafts() {
  return drafts
}

export function markDraftSynced(id: string) {
  const d = drafts.find((x) => x.id === id)
  if (d) d.synced = true
  return d
}
