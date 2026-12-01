/**
 * Expands the narrative seed into denser, seasonal chart-ready fixtures.
 * Keeps existing hand-authored IDs; only appends additive records.
 */
import type {
  ErpStore,
  GoodsReceipt,
  IncomingLot,
  Invoice,
  Lead,
  MaintenanceWo,
  Opportunity,
  QuantityAxes,
  SalesOrder,
  Shipment,
  Trip,
  WorkOrder,
} from './types'

const FAC = 'fac-moshi'

const day = (offset: number, hour = 10) => {
  const d = new Date('2026-11-14T00:00:00.000Z')
  d.setUTCDate(d.getUTCDate() + offset)
  d.setUTCHours(hour, 0, 0, 0)
  return d.toISOString()
}

function qty(partial: Partial<QuantityAxes> & { physical: number }): QuantityAxes {
  const physical = partial.physical
  const eligible = partial.eligible ?? 0
  const reserved = partial.reserved ?? 0
  const rejected = partial.rejected ?? 0
  const inTransit = partial.inTransit ?? 0
  const available = partial.available ?? Math.max(0, eligible - reserved)
  return { physical, eligible, reserved, available, rejected, inTransit }
}

type InboundSpec = {
  dayOffset: number
  hour?: number
  poId: string
  supplierId: string
  productId: string
  qty: number
  variance?: number
  uom: string
  vehicle: string
  lotPrefix: string
  qc?: IncomingLot['qcStatus']
}

/** Extra inbound waves across the last ~28 days for multi-category spend/volume charts. */
const INBOUND_WAVES: InboundSpec[] = [
  // Bulk wine cadence
  { dayOffset: -28, poId: 'PO-2610-014b', supplierId: 'sup-dodoma', productId: 'm-bulk-red', qty: 1800, variance: -12, uom: 'L', vehicle: 'T 201 WIN', lotPrefix: 'DW-BULK', qc: 'Released' },
  { dayOffset: -25, poId: 'PO-2610-014b', supplierId: 'sup-dodoma', productId: 'm-bulk-red', qty: 1600, uom: 'L', vehicle: 'T 202 WIN', lotPrefix: 'DW-BULK', qc: 'Released' },
  { dayOffset: -22, poId: 'PO-2610-015b', supplierId: 'sup-dodoma', productId: 'p-white', qty: 1400, variance: -6, uom: 'L', vehicle: 'T 203 WIN', lotPrefix: 'DW-WHT', qc: 'Released' },
  { dayOffset: -19, poId: 'PO-2610-014b', supplierId: 'sup-dodoma', productId: 'm-bulk-red', qty: 2000, uom: 'L', vehicle: 'T 204 WIN', lotPrefix: 'DW-BULK', qc: 'Released' },
  { dayOffset: -16, poId: 'PO-2610-015b', supplierId: 'sup-dodoma', productId: 'p-white', qty: 1200, variance: -4, uom: 'L', vehicle: 'T 205 WIN', lotPrefix: 'DW-WHT', qc: 'Partially Released' },
  { dayOffset: -13, poId: 'PO-2610-014b', supplierId: 'sup-dodoma', productId: 'm-bulk-red', qty: 1500, variance: -10, uom: 'L', vehicle: 'T 206 WIN', lotPrefix: 'DW-BULK', qc: 'Released' },
  { dayOffset: -9, poId: 'PO-2610-014b', supplierId: 'sup-dodoma', productId: 'm-bulk-red', qty: 1100, uom: 'L', vehicle: 'T 207 WIN', lotPrefix: 'DW-BULK', qc: 'QC Hold' },
  { dayOffset: -4, poId: 'PO-2610-015b', supplierId: 'sup-dodoma', productId: 'p-white', qty: 900, variance: -3, uom: 'L', vehicle: 'T 208 WIN', lotPrefix: 'DW-WHT', qc: 'Released' },
  // Packaging / materials — staggered so charts show 6–8 category days
  { dayOffset: -27, poId: 'PO-2610-016', supplierId: 'sup-pack', productId: 'm-bottle-750', qty: 10000, variance: -40, uom: 'ea', vehicle: 'T 301 PKG', lotPrefix: 'EAP-BTL', qc: 'Released' },
  { dayOffset: -24, poId: 'PO-2610-017', supplierId: 'sup-cork', productId: 'm-cork', qty: 12000, uom: 'ea', vehicle: 'T 302 CLK', lotPrefix: 'CCC-CORK', qc: 'Released' },
  { dayOffset: -21, poId: 'PO-2610-018', supplierId: 'sup-pack', productId: 'm-label-front', qty: 18000, variance: -30, uom: 'ea', vehicle: 'T 303 LBL', lotPrefix: 'EAP-LBL', qc: 'Released' },
  { dayOffset: -18, poId: 'PO-2610-019', supplierId: 'sup-pack', productId: 'm-carton-12', qty: 2200, uom: 'ea', vehicle: 'T 304 CTN', lotPrefix: 'EAP-CTN', qc: 'Released' },
  { dayOffset: -15, poId: 'PO-2610-016', supplierId: 'sup-pack', productId: 'm-bottle-pet', qty: 15000, variance: -75, uom: 'ea', vehicle: 'T 305 PET', lotPrefix: 'EAP-PET', qc: 'Released' },
  { dayOffset: -11, poId: 'PO-2610-020', supplierId: 'sup-sugar', productId: 'm-sugar', qty: 800, variance: -5, uom: 'kg', vehicle: 'T 306 SUG', lotPrefix: 'KSC-SUG', qc: 'Released' },
  { dayOffset: -7, poId: 'PO-2610-016', supplierId: 'sup-pack', productId: 'm-bottle-750', qty: 9000, uom: 'ea', vehicle: 'T 307 PKG', lotPrefix: 'EAP-BTL', qc: 'Released' },
  { dayOffset: -5, poId: 'PO-2610-018', supplierId: 'sup-pack', productId: 'm-label-front', qty: 11000, variance: -15, uom: 'ea', vehicle: 'T 308 LBL', lotPrefix: 'EAP-LBL', qc: 'Released' },
  { dayOffset: -2, poId: 'PO-2610-019', supplierId: 'sup-pack', productId: 'm-carton-12', qty: 1800, uom: 'ea', vehicle: 'T 309 CTN', lotPrefix: 'EAP-CTN', qc: 'Released' },
  { dayOffset: -1, poId: 'PO-2610-020', supplierId: 'sup-sugar', productId: 'm-sugar', qty: 600, uom: 'kg', vehicle: 'T 310 SUG', lotPrefix: 'KSC-SUG', qc: 'QC Hold' },
]

type ProdSpec = {
  dayOffset: number
  productId: string
  definitionId: string
  litres: number
  bottles: number
  status?: WorkOrder['status']
}

const PRODUCTION_WAVES: ProdSpec[] = [
  { dayOffset: -26, productId: 'p-red', definitionId: 'WD-RED-1', litres: 2400, bottles: 3200 },
  { dayOffset: -23, productId: 'p-white', definitionId: 'WD-WHT-1', litres: 1600, bottles: 2130 },
  { dayOffset: -20, productId: 'p-juice', definitionId: 'WD-JUICE-1', litres: 900, bottles: 1800 },
  { dayOffset: -17, productId: 'p-red', definitionId: 'WD-RED-1', litres: 2800, bottles: 3700 },
  { dayOffset: -14, productId: 'p-csd', definitionId: 'WD-CSD-1', litres: 700, bottles: 2100 },
  { dayOffset: -11, productId: 'p-white', definitionId: 'WD-WHT-1', litres: 1500, bottles: 2000 },
  { dayOffset: -8, productId: 'p-red', definitionId: 'WD-RED-1', litres: 2200, bottles: 2900 },
  { dayOffset: -3, productId: 'p-juice', definitionId: 'WD-JUICE-1', litres: 1100, bottles: 2200 },
]

export function enrichSeedStore(store: ErpStore): ErpStore {
  appendInboundWaves(store)
  appendProductionWaves(store)
  appendCrmSellFinance(store)
  appendRunImprove(store)
  appendJournalNoise(store)
  return store
}

function appendInboundWaves(store: ErpStore) {
  const trips: Trip[] = []
  const receipts: GoodsReceipt[] = []
  const lots: IncomingLot[] = []

  INBOUND_WAVES.forEach((wave, i) => {
    const n = String(i + 1).padStart(2, '0')
    const tripId = `TRP-RICH-${n}`
    const grnId = `GRN-RICH-${n}`
    const lotId = `IL-RICH-${n}`
    const variance = wave.variance ?? 0
    const measured = wave.qty + variance
    const at = day(wave.dayOffset, wave.hour ?? 11)

    trips.push({
      id: tripId,
      purchaseOrderId: wave.poId,
      supplierId: wave.supplierId,
      vehicle: wave.vehicle,
      driver: i % 2 === 0 ? 'Eliud Massawe' : 'Anna Mbwilo',
      plannedQty: wave.qty,
      plannedLitres: wave.uom === 'L' ? wave.qty : undefined,
      uom: wave.uom,
      eta: at,
      status: 'Received',
    })

    receipts.push({
      id: grnId,
      tripId,
      supplierLot: `${wave.lotPrefix}-${8800 + i}`,
      dispatchedQty: wave.qty,
      measuredQty: measured,
      varianceQty: variance,
      dispatchedLitres: wave.uom === 'L' ? wave.qty : undefined,
      measuredLitres: wave.uom === 'L' ? measured : undefined,
      varianceLitres: wave.uom === 'L' ? variance : undefined,
      uom: wave.uom,
      status: 'Posted',
      incomingLotId: lotId,
      evidence: `rich-${n}.pdf`,
      postedAt: at,
    })

    const qc = wave.qc || 'Released'
    const eligible = qc === 'Released' || qc === 'Partially Released' ? measured * (qc === 'Partially Released' ? 0.7 : 1) : 0
    lots.push({
      id: lotId,
      receiptId: grnId,
      productId: wave.productId,
      litres: measured,
      qcStatus: qc,
      quantities: qty({
        physical: measured,
        eligible,
        available: Math.max(0, eligible * 0.55),
        reserved: Math.max(0, eligible * 0.1),
        rejected: qc === 'Rejected' ? measured * 0.05 : 0,
      }),
    })

    if (qc === 'QC Hold' || qc === 'Partially Released') {
      store.inspections.push({
        id: `INS-RICH-${n}`,
        lotId,
        lotType: 'incoming',
        status: qc === 'QC Hold' ? 'Pending' : 'Complete',
        disposition: qc === 'QC Hold' ? undefined : 'Released',
        scopedQty: eligible || undefined,
      })
    }
  })

  // Ensure packaging POs stay open for category chart volume.
  for (const po of store.purchaseOrders) {
    if (['PO-2610-016', 'PO-2610-017', 'PO-2610-018', 'PO-2610-019', 'PO-2610-020', 'PO-2610-014b', 'PO-2610-015b'].includes(po.id)) {
      if (po.status === 'Closed') po.status = 'Open'
    }
  }

  store.trips.push(...trips)
  store.receipts.push(...receipts)
  store.incomingLots.push(...lots)
}

function appendProductionWaves(store: ErpStore) {
  const workOrders: WorkOrder[] = []

  PRODUCTION_WAVES.forEach((wave, i) => {
    const n = String(i + 1).padStart(2, '0')
    const woId = `WO-RICH-${n}`
    const flId = `FL-RICH-${n}`
    const closedAt = day(wave.dayOffset, 17)
    const released = Math.round(wave.bottles * 0.97)
    const held = wave.bottles - released

    workOrders.push({
      id: woId,
      productId: wave.productId,
      definitionId: wave.definitionId,
      definitionVersion: 1,
      targetLitres: wave.litres,
      status: 'Closed',
      outputBottles: wave.bottles,
      releasedBottles: released,
      heldBottles: held,
      closedAt,
      inputs: [
        { productId: wave.productId === 'p-csd' || wave.productId === 'p-juice' ? 'm-sugar' : 'm-bulk-red', plannedQty: wave.litres * 1.02, actualQty: wave.litres, uom: wave.productId === 'p-csd' || wave.productId === 'p-juice' ? 'kg' : 'L' },
        { productId: wave.productId === 'p-csd' ? 'm-bottle-pet' : 'm-bottle-750', plannedQty: wave.bottles, actualQty: wave.bottles, uom: 'ea' },
      ],
      outputs: [
        { productId: wave.productId, plannedQty: wave.litres, actualQty: wave.litres * 0.99, uom: 'L', finishedLotId: flId },
        ...(wave.productId === 'p-red'
          ? [{ productId: 'p-lees', plannedQty: wave.litres * 0.015, actualQty: wave.litres * 0.014, uom: 'L' }]
          : []),
      ],
    })

    store.finishedLots.push({
      id: flId,
      workOrderId: woId,
      productId: wave.productId,
      bottles: wave.bottles,
      qcStatus: held > 40 ? 'Partially Released' : 'Released',
      quantities: qty({
        physical: wave.bottles,
        eligible: released,
        reserved: Math.round(released * 0.2),
        available: Math.round(released * 0.55),
        rejected: held,
      }),
    })

    store.inspections.push({
      id: `INS-FL-RICH-${n}`,
      lotId: flId,
      lotType: 'finished',
      status: 'Complete',
      disposition: 'Released',
      scopedQty: released,
      results: { fill: 'pass', label: 'pass', seal: 'pass' },
    })
  })

  store.workOrders.push(...workOrders)

  // In-progress juice/CSD fill for live production charts
  store.workOrders.push({
    id: 'WO-RICH-LIVE',
    productId: 'p-csd',
    definitionId: 'WD-CSD-1',
    definitionVersion: 1,
    targetLitres: 600,
    status: 'In progress',
    outputBottles: 900,
    inputs: [
      { productId: 'm-sugar', plannedQty: 48, actualQty: 40, uom: 'kg' },
      { productId: 'm-bottle-pet', plannedQty: 1818, actualQty: 900, uom: 'ea' },
    ],
    outputs: [{ productId: 'p-csd', plannedQty: 600, actualQty: 297, uom: 'L' }],
  })
}

function appendCrmSellFinance(store: ErpStore) {
  const extraLeads: Lead[] = [
    { id: 'LD-005', name: 'Patricia Kimaro', company: 'Moshi Campus Catering', email: 'patricia@mcc.tz', status: 'Qualified', ownerId: 'u-sales', source: 'Referral' },
    { id: 'LD-006', name: 'Oscar Mtui', company: 'Kilimanjaro Airport Retail', email: 'oscar@kai.tz', status: 'Contacted', ownerId: 'u-sales', source: 'Cold outreach' },
    { id: 'LD-007', name: 'Beatrice Mushi', company: 'Safari Camp Collective', email: 'beatrice@scc.tz', status: 'New', ownerId: 'u-sales', source: 'Trade show' },
    { id: 'LD-008', name: 'Daniel Shao', company: 'Lake Victoria Markets', email: 'daniel@lvm.tz', status: 'Converted', ownerId: 'u-sales', source: 'Partner' },
    { id: 'LD-009', name: 'Ruth Lyimo', company: 'Arusha Night Circuit', email: 'ruth@anc.tz', status: 'Qualified', ownerId: 'u-sales', source: 'Field' },
    { id: 'LD-010', name: 'Hassan Ally', company: 'Coastal Bottle Shops', email: 'hassan@cbs.tz', status: 'New', ownerId: 'u-sales', source: 'WhatsApp' },
  ]

  const extraOpps: Opportunity[] = [
    { id: 'OPP-009', accountId: 'ACC-001', name: 'Harvest red allocation', stage: 'Negotiation', amount: 31000000, probability: 70, expectedClose: '2026-11-28', ownerId: 'u-sales', status: 'Open' },
    { id: 'OPP-010', accountId: 'ACC-002', name: 'Banquet white pour', stage: 'Proposal', amount: 7800000, probability: 50, expectedClose: '2026-12-02', ownerId: 'u-sales', status: 'Open' },
    { id: 'OPP-011', accountId: 'ACC-004', name: 'Resort festive crates', stage: 'Qualify', amount: 14500000, probability: 35, expectedClose: '2026-12-18', ownerId: 'u-sales', status: 'Open' },
    { id: 'OPP-012', accountId: 'ACC-005', name: 'Southern CSD intro', stage: 'Proposal', amount: 5600000, probability: 45, expectedClose: '2026-12-10', ownerId: 'u-sales', status: 'Open' },
    { id: 'OPP-013', accountId: 'ACC-003', name: 'Campus juice contract', stage: 'Negotiation', amount: 4200000, probability: 65, expectedClose: '2026-11-22', ownerId: 'u-sales', status: 'Open' },
    { id: 'OPP-014', accountId: 'ACC-006', name: 'Lakeside reopen kit', stage: 'Qualify', amount: 3300000, probability: 20, expectedClose: '2026-12-22', ownerId: 'u-sales', status: 'Open' },
    { id: 'OPP-015', accountId: 'ACC-001', name: 'Q1 distributor floor', stage: 'Proposal', amount: 25000000, probability: 55, expectedClose: '2026-12-28', ownerId: 'u-sales', status: 'Open' },
    { id: 'OPP-016', accountId: 'ACC-002', name: 'Hotel mini-bar whites', stage: 'Qualify', amount: 2900000, probability: 28, expectedClose: '2026-12-12', ownerId: 'u-sales', status: 'Open' },
  ]

  const extraOrders: SalesOrder[] = [
    {
      id: 'SO-RICH-01',
      accountId: 'ACC-001',
      opportunityId: 'OPP-009',
      status: 'Delivered',
      lines: [{ productId: 'p-red', cases: 150, unitPrice: 49000 }],
      reservedLotId: 'FL-RICH-01',
    },
    {
      id: 'SO-RICH-02',
      accountId: 'ACC-002',
      status: 'Dispatched',
      lines: [
        { productId: 'p-white', cases: 60, unitPrice: 46000 },
        { productId: 'p-red', cases: 30, unitPrice: 51000 },
      ],
      reservedLotId: 'FL-RICH-02',
    },
    {
      id: 'SO-RICH-03',
      accountId: 'ACC-004',
      status: 'Picked',
      lines: [{ productId: 'p-red', cases: 90, unitPrice: 50000 }],
      reservedLotId: 'FL-RICH-04',
    },
    {
      id: 'SO-RICH-04',
      accountId: 'ACC-003',
      status: 'Approved',
      lines: [{ productId: 'p-juice', cases: 80, unitPrice: 22000 }],
      reservedLotId: 'FL-RICH-03',
    },
    {
      id: 'SO-RICH-05',
      accountId: 'ACC-005',
      status: 'Draft',
      lines: [{ productId: 'p-csd', cases: 200, unitPrice: 17500 }],
    },
    {
      id: 'SO-RICH-06',
      accountId: 'ACC-001',
      status: 'Reserved',
      lines: [{ productId: 'p-white', cases: 110, unitPrice: 45500 }],
      reservedLotId: 'FL-RICH-06',
    },
  ]

  const extraShipments: Shipment[] = [
    { id: 'SHP-RICH-01', salesOrderId: 'SO-RICH-01', status: 'Delivered', cases: 150, podSigned: true },
    { id: 'SHP-RICH-02', salesOrderId: 'SO-RICH-02', status: 'In transit', cases: 90, podSigned: false },
    { id: 'SHP-RICH-03', salesOrderId: 'SO-RICH-03', status: 'Picked', cases: 90, podSigned: false },
    { id: 'SHP-RICH-04', salesOrderId: 'SO-2610-09', status: 'Delivered', cases: 40, podSigned: true },
    { id: 'SHP-RICH-05', salesOrderId: 'SO-RICH-06', status: 'In transit', cases: 55, podSigned: false },
  ]

  const extraInvoices: Invoice[] = [
    { id: 'INV-RICH-01', accountId: 'ACC-001', salesOrderId: 'SO-RICH-01', amount: 7350000, paid: 7350000, status: 'Paid' },
    { id: 'INV-RICH-02', accountId: 'ACC-002', salesOrderId: 'SO-RICH-02', amount: 4290000, paid: 1500000, status: 'Partially paid' },
    { id: 'INV-RICH-03', accountId: 'ACC-004', salesOrderId: 'SO-RICH-03', amount: 4500000, paid: 0, status: 'Open' },
    { id: 'INV-RICH-04', accountId: 'ACC-003', salesOrderId: 'SO-RICH-04', amount: 1760000, paid: 0, status: 'Overdue' },
    { id: 'INV-RICH-05', accountId: 'ACC-005', salesOrderId: 'SO-2610-13', amount: 2100000, paid: 400000, status: 'Partially paid' },
    { id: 'INV-RICH-06', accountId: 'ACC-001', salesOrderId: 'SO-RICH-06', amount: 5005000, paid: 0, status: 'Open' },
    { id: 'INV-RICH-07', accountId: 'ACC-002', salesOrderId: 'SO-2610-10', amount: 1800000, paid: 0, status: 'Overdue' },
  ]

  store.leads.push(...extraLeads)
  store.opportunities.push(...extraOpps)
  store.salesOrders.push(...extraOrders)
  store.shipments.push(...extraShipments)
  store.invoices.push(...extraInvoices)

  store.activities.push(
    { id: 'ACT-RICH-01', type: 'call', subject: 'Harvest allocation follow-up', accountId: 'ACC-001', opportunityId: 'OPP-009', dueAt: day(-1), status: 'Overdue', ownerId: 'u-sales' },
    { id: 'ACT-RICH-02', type: 'meeting', subject: 'Resort cellar walkthrough', accountId: 'ACC-004', opportunityId: 'OPP-011', dueAt: day(4), status: 'Open', ownerId: 'u-sales' },
    { id: 'ACT-RICH-03', type: 'task', subject: 'Send juice COA to campus catering', accountId: 'ACC-003', dueAt: day(2), status: 'Open', ownerId: 'u-sales' },
    { id: 'ACT-RICH-04', type: 'call', subject: 'Collect overdue INV-RICH-04', accountId: 'ACC-003', dueAt: day(0), status: 'Open', ownerId: 'u-fin' },
  )

  store.campaigns.push(
    { id: 'CMP-005', name: 'Northern harvest dinners', status: 'Active', channel: 'Events + WhatsApp', memberCount: 55, responses: 24 },
    { id: 'CMP-006', name: 'CSD campus launch', status: 'Planned', channel: 'Campus ambassadors', memberCount: 30, responses: 0 },
  )

  store.contacts.push(
    { id: 'CT-007', accountId: 'ACC-006', name: 'Amina Juma', email: 'amina@lakeside.tz', role: 'Buyer', phone: '+255 755 100 200' },
    { id: 'CT-008', accountId: 'ACC-002', name: 'Peter Mrema', email: 'p.mrema@hotels.tz', role: 'Chef' },
  )
}

function appendRunImprove(store: ErpStore) {
  const maint: MaintenanceWo[] = [
    { id: 'MWO-RICH-01', assetId: 'AST-FILL-01', title: 'Change filler nozzles (Line A)', status: 'Open', priority: 'High' },
    { id: 'MWO-RICH-02', assetId: 'AST-FILL-02', title: 'Inspect CSD carbonator seals', status: 'In progress', priority: 'Medium' },
    { id: 'MWO-RICH-03', assetId: 'AST-FORK-01', title: 'Replace reach-truck tires', status: 'Open', priority: 'Low' },
    { id: 'MWO-RICH-04', assetId: 'AST-CIP-01', title: 'Post-seal leak test', status: 'Open', priority: 'High' },
    { id: 'MWO-RICH-05', assetId: 'AST-LAB-01', title: 'Spectrophotometer lamp hours', status: 'Completed', priority: 'Low' },
  ]
  store.maintenanceWos.push(...maint)

  store.actions.push(
    { id: 'ACTN-08', title: 'Stabilize bulk wine inbound variance', owner: 'Procurement', status: 'In progress', dueAt: day(6), metricId: 'recv-variance-rate' },
    { id: 'ACTN-09', title: 'Clear packaging QC holds before festive pack', owner: 'Quality', status: 'Open', dueAt: day(2), metricId: 'qc-hold-count' },
    { id: 'ACTN-10', title: 'Lift tank mix staging CIP backlog', owner: 'Maintenance', status: 'Open', dueAt: day(3), metricId: 'tank-utilization' },
    { id: 'ACTN-11', title: 'Recover overdue hospitality invoices', owner: 'Finance', status: 'In progress', dueAt: day(5), metricId: 'ar-outstanding' },
    { id: 'ACTN-12', title: 'Improve northern OTIF after harvest peak', owner: 'Dispatch', status: 'Open', dueAt: day(9), metricId: 'otif' },
    { id: 'ACTN-13', title: 'Close open negotiation pipeline gaps', owner: 'Sales', status: 'Open', dueAt: day(4), metricId: 'pipeline-value' },
  )

  store.attendanceExceptions.push(
    { id: 'ATT-X-05', employeeId: 'EMP-08', date: '2026-11-09', issue: 'Shift swap without approval', status: 'Pending' },
    { id: 'ATT-X-06', employeeId: 'EMP-01', date: '2026-11-08', issue: 'Early clock-in 35 min', status: 'Approved' },
  )

  store.employees.push(
    { id: 'EMP-11', name: 'Zainab Ally', department: 'Production', shift: 'Night A' },
    { id: 'EMP-12', name: 'Godfrey Mushi', department: 'Warehouse', shift: 'Night A' },
  )

  // Slightly fuller tank story for utilization chart
  const staging = store.tanks.find((t) => t.id === 'T-03')
  if (staging) {
    staging.contentsL = 900
    staging.lotContributions = [{ lotId: 'IL-RICH-07', litres: 900 }]
  }
}

function appendJournalNoise(store: ErpStore) {
  const extras = [
    { id: 'EVT-RICH-01', type: 'ReceiptPosted', offset: -28, sourceId: 'GRN-RICH-01', payload: { measuredQty: 1788 } },
    { id: 'EVT-RICH-02', type: 'ProductionExecuted', offset: -26, sourceId: 'WO-RICH-01', payload: { bottles: 3200 } },
    { id: 'EVT-RICH-03', type: 'ShipmentDispatched', offset: -18, sourceId: 'SHP-RICH-01', payload: { cases: 150 } },
    { id: 'EVT-RICH-04', type: 'PaymentPosted', offset: -10, sourceId: 'INV-RICH-01', payload: { paid: 7350000 } },
    { id: 'EVT-RICH-05', type: 'QualityDisposition', offset: -9, sourceId: 'INS-RICH-07', payload: { disposition: 'Held' } },
    { id: 'EVT-RICH-06', type: 'ReceiptPosted', offset: -5, sourceId: 'GRN-RICH-16', payload: { measuredQty: 10985 } },
    { id: 'EVT-RICH-07', type: 'ProductionExecuted', offset: -3, sourceId: 'WO-RICH-08', payload: { bottles: 2200 } },
  ]
  for (const e of extras) {
    store.journal.push({
      id: e.id,
      type: e.type,
      actorId: 'u-admin',
      actorName: 'Amina Mwanga',
      at: day(e.offset, 12),
      facilityId: FAC,
      sourceType: e.type,
      sourceId: e.sourceId,
      payload: e.payload,
    })
  }
}
