import { beforeEach, describe, expect, it } from 'vitest'
import { resetStore, useStore } from '../server/domain/store'
import { SEED_VERSION } from '../server/domain/seed'
import {
  arAging,
  bomCostMix,
  crmFunnel,
  inboundByCategoryOverTime,
  inboundVolumeSeries,
  pipelineByStage,
  procurementSpendByCategoryOverTime,
  productionOutput,
  productionOutputByProductOverTime,
  qcStatusMix,
  tankUtilization,
} from '../server/domain/charts'

describe('demo seed volume', () => {
  beforeEach(() => {
    resetStore()
  })

  it('exposes a stable seed version for idempotent resets', () => {
    expect(SEED_VERSION).toMatch(/^2026-/)
    const a = useStore()
    const b = resetStore()
    expect(a.receipts.length).toBe(b.receipts.length)
    expect(b.users.length).toBeGreaterThanOrEqual(10)
    expect(b.roles.length).toBeGreaterThanOrEqual(15)
    expect(b.roles.some((r) => r.id === 'admin' && r.permissions.includes('admin.*'))).toBe(true)
  })

  it('seeds enough records for chart-ready module overviews', () => {
    const store = useStore()
    expect(SEED_VERSION).toMatch(/modern-ops|charts|fg-materials|wine-attrs|cms/)
    expect(store.receipts.length).toBeGreaterThanOrEqual(25)
    expect(store.incomingLots.length).toBeGreaterThanOrEqual(25)
    expect(store.tanks.length).toBeGreaterThanOrEqual(4)
    expect(store.inspections.length).toBeGreaterThanOrEqual(12)
    expect(store.workOrders.length).toBeGreaterThanOrEqual(12)
    expect(store.finishedLots.length).toBeGreaterThanOrEqual(10)
    expect(store.accounts.length).toBeGreaterThanOrEqual(5)
    expect(store.leads.length).toBeGreaterThanOrEqual(8)
    expect(store.opportunities.length).toBeGreaterThanOrEqual(14)
    expect(store.activities.length).toBeGreaterThanOrEqual(10)
    expect(store.salesOrders.length).toBeGreaterThanOrEqual(10)
    expect(store.shipments.length).toBeGreaterThanOrEqual(6)
    expect(store.invoices.length).toBeGreaterThanOrEqual(10)
    expect(store.maintenanceWos.length).toBeGreaterThanOrEqual(8)
    expect(store.employees.length).toBeGreaterThanOrEqual(10)
    const linkedLogins = [
      'u-admin',
      'u-recv',
      'u-qc',
      'u-prod',
      'u-sales',
      'u-fin',
      'u-op',
      'u-wh',
    ]
    for (const userId of linkedLogins) {
      const employee = store.employees.find((row) => row.linkedUserId === userId)
      expect(employee, `${userId} linked employee`).toBeTruthy()
      expect(employee?.jobId, `${userId} job`).toBeTruthy()
      expect(employee?.dayBoundary, `${userId} day boundary`).toBeTruthy()
      const job = store.hrJobs.find((row) => row.id === employee?.jobId)
      expect(job?.dayCloseTemplateId, `${userId} day-close template`).toBeTruthy()
    }
    expect(store.employees.some((row) => !row.linkedUserId && row.attendanceOnly)).toBe(true)
    expect(store.employees.find((row) => row.id === 'EMP-10')?.payroll?.salary).toBeGreaterThan(0)
    expect(store.hrJobs.some((row) => row.dayCloseTemplateId === 'DCT-SALES')).toBe(true)
    expect(store.hrLeaveRequests.length).toBeGreaterThan(0)
    expect(store.hrAttendance.length).toBeGreaterThan(0)
    expect(new Set(store.employees.map((row) => row.id)).size).toBe(store.employees.length)
    expect(store.actions.length).toBeGreaterThanOrEqual(10)
    expect(store.metrics.length).toBeGreaterThanOrEqual(8)
    expect(store.journal.length).toBeGreaterThanOrEqual(14)
    expect(store.config.procurementCategories.length).toBeGreaterThanOrEqual(5)
    expect(store.products.some((p) => p.itemType === 'packaging')).toBe(true)
    for (const id of ['p-red', 'p-white', 'p-noir'] as const) {
      const wine = store.products.find((p) => p.id === id)
      expect(wine?.brand, `${id} brand`).toBeTruthy()
      expect(wine?.vintage, `${id} vintage`).toBeTruthy()
      expect(wine?.origin, `${id} origin`).toBeTruthy()
      expect(wine?.abv, `${id} abv`).toBeGreaterThan(0)
    }
    expect(SEED_VERSION).toMatch(/wine-attrs|cms/)
    expect(store.purchaseOrders.some((p) => store.products.find((x) => x.id === p.productId)?.family === 'bottles')).toBe(true)
    expect(store.purchaseOrders.some((p) => (p.lines?.length || 0) > 1)).toBe(true)
    const redBom = store.workDefinitions.find((d) => d.id === 'WD-RED-1')
    expect(redBom?.inputs.length).toBeGreaterThanOrEqual(4)
    expect(redBom?.outputs.length).toBeGreaterThanOrEqual(2)
    expect(store.workOrders.some((w) => (w.inputs?.length || 0) > 1 && (w.outputs?.length || 0) > 1)).toBe(true)
  })

  it('produces non-empty chart series from fixtures', () => {
    const store = useStore()
    expect(inboundVolumeSeries(store, { range: 'all' }).some((p) => p.value > 0)).toBe(true)
    expect(inboundVolumeSeries(store, { range: '30d', family: 'wine' }).some((p) => p.value > 0)).toBe(true)
    expect(inboundVolumeSeries(store, { range: '30d' }).length).toBeGreaterThanOrEqual(6)
    const pipeline = pipelineByStage(store)
    expect(pipeline.every((p) => p.value > 0)).toBe(true)
    expect(crmFunnel(store).every((p) => p.value >= 0)).toBe(true)
    expect(crmFunnel(store)[0]!.value).toBeGreaterThanOrEqual(8)
    expect(qcStatusMix(store).length).toBeGreaterThanOrEqual(2)
    expect(tankUtilization(store).length).toBeGreaterThanOrEqual(4)
    expect(productionOutput(store).length).toBeGreaterThanOrEqual(8)
    expect(arAging(store).every((p) => p.value > 0)).toBe(true)
  })

  it('builds date-based grouped multi-series charts', () => {
    const store = useStore()
    const spend = procurementSpendByCategoryOverTime(store, { range: '30d' })
    expect(spend.categories.length).toBeGreaterThanOrEqual(6)
    expect(spend.series.length).toBeGreaterThanOrEqual(4)
    expect(spend.series.some((s) => s.id === 'wine')).toBe(true)
    expect(spend.series.some((s) => s.id === 'bottles')).toBe(true)
    expect(spend.series.some((s) => s.id === 'closures' || s.id === 'labels' || s.id === 'cartons')).toBe(true)

    const inbound = inboundByCategoryOverTime(store, { range: '30d' })
    expect(inbound.categories.length).toBeGreaterThanOrEqual(6)
    expect(inbound.series.length).toBeGreaterThanOrEqual(4)

    const outputs = productionOutputByProductOverTime(store, { range: '30d' })
    expect(outputs.categories.length).toBeGreaterThanOrEqual(6)
    expect(outputs.series.length).toBeGreaterThanOrEqual(3)

    const bom = bomCostMix(store, 'WD-RED-1')
    expect(bom.length).toBeGreaterThanOrEqual(4)
    expect(bom.every((p) => p.value > 0)).toBe(true)
  })
})
