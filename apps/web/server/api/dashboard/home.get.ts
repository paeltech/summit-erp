import { useStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import {
  arAging,
  buildPriorities,
  inboundVolumeSeries,
  pipelineByStage,
  procurementSpendByCategoryOverTime,
  qcStatusMix,
} from '../../domain/charts'
import { buildAssistInsights, buildSituations } from '../../domain/situations'
import {
  facilityInScope,
  inRange,
  matchesFamily,
  parseDashboardFilters,
  showMake,
  showRun,
  showSell,
} from '../../domain/filters'
import { finishedLotDate, incomingLotDate, invoiceDate, receiptDate } from '../../domain/dates'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const store = useStore()
  const filters = parseDashboardFilters(getQuery(event) as Record<string, unknown>)

  if (!facilityInScope(store, filters.facilityId)) {
    return {
      filters,
      facilities: store.facilities,
      kpis: [],
      priorities: [],
      situations: [],
      insights: ['No facility in scope for the current filters.'],
      inboundChart: [],
      spendByCategoryOverTime: { categories: [], series: [] },
      pipelineChart: [],
      qcChart: [],
      arChart: [],
    }
  }

  const receiptsInScope = store.receipts.filter((r) => {
    if (!inRange(receiptDate(store, r), filters.range)) return false
    const trip = store.trips.find((t) => t.id === r.tripId)
    const po = trip ? store.purchaseOrders.find((p) => p.id === trip.purchaseOrderId) : undefined
    const lot = store.incomingLots.find((l) => l.id === r.incomingLotId)
    const productId = lot?.productId || po?.productId
    return matchesFamily(store, productId, filters.family)
  })

  const varianceAbs = receiptsInScope.reduce((s, r) => s + Math.abs(r.varianceQty ?? r.varianceLitres ?? 0), 0)
  const pipeline = store.opportunities
    .filter((o) => o.status === 'Open' && inRange(o.expectedClose, filters.range))
    .reduce((s, o) => s + o.amount, 0)
  const holds =
    store.incomingLots.filter(
      (l) =>
        l.qcStatus === 'QC Hold' &&
        matchesFamily(store, l.productId, filters.family) &&
        inRange(incomingLotDate(store, l.id), filters.range),
    ).length +
    store.finishedLots.filter(
      (l) =>
        l.qcStatus === 'QC Hold' &&
        matchesFamily(store, l.productId, filters.family) &&
        inRange(finishedLotDate(store, l.id), filters.range),
    ).length
  const invoicesInScope = store.invoices.filter((inv) => inRange(invoiceDate(store, inv.id), filters.range))
  const ar = invoicesInScope.reduce((s, i) => s + (i.amount - i.paid), 0)
  const availableCases = Math.round(
    store.finishedLots
      .filter(
        (l) =>
          matchesFamily(store, l.productId, filters.family) &&
          inRange(finishedLotDate(store, l.id), filters.range),
      )
      .reduce((s, l) => s + l.quantities.available, 0) / 12,
  )

  const kpis = [
    showMake(filters.lens) && {
      label: 'Lots on QC hold',
      value: holds,
      delta: 'Metric · qc-hold-count',
      href: '/make-and-trace/quality',
      suffix: '',
    },
    showMake(filters.lens) && {
      label: 'Receiving variance (L)',
      value: varianceAbs,
      delta: 'Metric · recv-variance-rate',
      href: '/make-and-trace/procurement/receipts',
      suffix: ' L',
    },
    showSell(filters.lens) && {
      label: 'Open pipeline',
      value: Math.round(pipeline / 1_000_000),
      delta: 'Metric · pipeline-value',
      href: '/sell-and-settle/crm/pipeline',
      suffix: 'M TZS',
    },
    showSell(filters.lens) && {
      label: 'AR outstanding',
      value: Math.round(ar / 1_000_000),
      delta: 'Metric · ar-outstanding',
      href: '/sell-and-settle/finance',
      suffix: 'M TZS',
    },
    showMake(filters.lens) && {
      label: 'Saleable stock',
      value: availableCases,
      delta: 'Finished lots available',
      href: '/make-and-trace/inventory',
      suffix: ' cases',
    },
    showRun(filters.lens) && {
      label: 'Open actions',
      value: store.actions.filter((a) => a.status !== 'Completed' && inRange(a.dueAt, filters.range)).length,
      delta: 'Management queue',
      href: '/run-and-improve/analytics/actions',
      suffix: '',
    },
  ].filter(Boolean)

  return {
    filters,
    facilities: store.facilities,
    kpis,
    inboundChart: showMake(filters.lens)
      ? inboundVolumeSeries(store, { range: filters.range, family: filters.family })
      : [],
    spendByCategoryOverTime: showMake(filters.lens)
      ? procurementSpendByCategoryOverTime(store, {
          range: filters.range,
          categories:
            filters.family === 'all'
              ? ['wine', 'bottles', 'closures', 'labels', 'cartons']
              : [filters.family],
        })
      : { categories: [], series: [] },
    pipelineChart: showSell(filters.lens)
      ? pipelineByStage({
          ...store,
          opportunities: store.opportunities.filter((o) => inRange(o.expectedClose, filters.range)),
        })
      : [],
    qcChart: showMake(filters.lens)
      ? qcStatusMix(
          {
            ...store,
            incomingLots: store.incomingLots.filter((l) => inRange(incomingLotDate(store, l.id), filters.range)),
            finishedLots: store.finishedLots.filter((l) => inRange(finishedLotDate(store, l.id), filters.range)),
          },
          { family: filters.family },
        )
      : [],
    arChart: showSell(filters.lens) ? arAging({ ...store, invoices: invoicesInScope }) : [],
    priorities: buildPriorities(store, filters),
    ...(() => {
      const situations = buildSituations(store, filters)
      return { situations, insights: buildAssistInsights(store, situations) }
    })(),
  }
})
