/** Role id — seeded defaults plus admin-created custom roles. */
export type Role = string

export type PermissionGroup = 'make' | 'sell' | 'run' | 'admin' | 'cms'

export type PermissionDef = {
  id: string
  label: string
  group: PermissionGroup
  description?: string
}

/** Admin-configurable role with an explicit permission set. */
export type RoleDefinition = {
  id: string
  label: string
  description: string
  permissions: string[]
  active: boolean
  /** Seed / built-in role — id is immutable; may still be disabled or re-permissioned. */
  system: boolean
}

export type QuantityAxes = {
  physical: number
  eligible: number
  reserved: number
  available: number
  rejected: number
  inTransit: number
}

export type JournalEvent = {
  id: string
  type: string
  actorId: string
  actorName: string
  at: string
  facilityId: string
  sourceType?: string
  sourceId?: string
  payload: Record<string, unknown>
  idempotencyKey?: string
}

export type User = {
  id: string
  email: string
  name: string
  role: Role
  facilityId: string
  password: string
}

export type Facility = {
  id: string
  name: string
  location: string
  /** Optional legal / operating entity code for multi-entity reporting (jsonb-safe). */
  legalEntityId?: string
  legalEntityName?: string
}

/** Configurable taxonomy option used by filters and admin configuration. */
export type ConfigOption = {
  id: string
  label: string
  active: boolean
  /** Optional unit hint for procurement categories (L, ea, kg, case). */
  uom?: string
}

/** Retail barcode symbologies supported for SKU labels. */
export type BarcodeSymbology = 'CODE128' | 'EAN13' | 'UPCA'

/** Fields that may be interpolated into a QR payload template. */
export type QrPayloadField =
  | 'productId'
  | 'sku'
  | 'name'
  | 'unitType'
  | 'uniqueId'
  | 'lotId'
  | 'facilityId'

/** Unit hierarchy levels that receive distinct QR codes. */
export type LabelUnitType = 'bottle' | 'pack' | 'pallet'

/** Admin-configurable product labeling (barcodes + unit QR). */
export type LabelingConfig = {
  barcodeEnabled: boolean
  barcodeSymbology: BarcodeSymbology
  /** Numeric/company prefix applied when generating EAN-13 / UPC-A / CODE128 values. */
  barcodePrefix: string
  skuLevelEnabled: boolean
  bottleQrEnabled: boolean
  packQrEnabled: boolean
  palletQrEnabled: boolean
  /** Which fields operators expect in the QR payload (documentation + validation). */
  qrPayloadFields: QrPayloadField[]
  /**
   * QR payload template. Tokens: {productId} {sku} {name} {unitType} {uniqueId} {lotId} {facilityId}
   * Example: SUMMIT|{sku}|{unitType}|{uniqueId}
   */
  qrPayloadTemplate: string
  /** Human-readable SKU label line template. */
  skuLabelTemplate: string
  /** Human-readable unit label line template. */
  unitLabelTemplate: string
}

export type TenantConfig = {
  productCategories: ConfigOption[]
  procurementCategories: ConfigOption[]
  crmRegions: ConfigOption[]
  accountTypes: ConfigOption[]
  departments: ConfigOption[]
  priorities: ConfigOption[]
  qcStatuses: ConfigOption[]
  labeling: LabelingConfig
}

export type Product = {
  id: string
  sku: string
  name: string
  /** Category id from tenant config (finished goods or materials). */
  family: string
  /** finished_good | raw_material | packaging */
  itemType: 'finished_good' | 'raw_material' | 'packaging'
  uom: string
  /** Standard unit cost in TZS for spend / BOM cost charts. */
  unitCost?: number
  fillMl?: number
  bottlesPerCase?: number
  /** Wine brand. Required for bottled wine finished goods. */
  brand?: string
  vintage?: string
  origin?: string
  /** Alcohol by volume, percent. Required for bottled wine finished goods. */
  abv?: number
  /** Retail / SKU barcode value (symbology from tenant labeling config). */
  barcode?: string
  version: number
  status: string
}

/** Traceability QR for an individual bottle, pack (case), or pallet. */
export type UnitLabel = {
  id: string
  productId: string
  lotId: string
  unitType: LabelUnitType
  uniqueId: string
  qrPayload: string
  createdAt: string
}

export type Supplier = {
  id: string
  name: string
  terms: string
  leadDays: number
  status: string
}

export type Requisition = {
  id: string
  supplierId: string
  productId: string
  /** Quantity in product.uom (litres for bulk wine, each for bottles/packaging). */
  plannedQty: number
  /** @deprecated use plannedQty — kept for liquid-era call sites */
  plannedLitres?: number
  uom: string
  /** Multi-item lines when a req covers several materials. */
  lines?: ProcurementLine[]
  status: string
  requestedBy: string
  createdAt: string
}

export type PurchaseOrder = {
  id: string
  requisitionId?: string
  supplierId: string
  productId: string
  plannedQty: number
  plannedLitres?: number
  uom: string
  unitCost?: number
  /** Multi-item lines when a PO covers several materials. */
  lines?: ProcurementLine[]
  status: string
  createdAt: string
}

export type Trip = {
  id: string
  purchaseOrderId: string
  supplierId: string
  vehicle: string
  driver: string
  plannedQty: number
  plannedLitres?: number
  uom: string
  eta: string
  status: string
}

export type GoodsReceipt = {
  id: string
  tripId: string
  supplierLot: string
  dispatchedQty: number
  measuredQty: number
  varianceQty: number
  /** @deprecated aliases for liquid receipts */
  dispatchedLitres?: number
  measuredLitres?: number
  varianceLitres?: number
  uom: string
  status: string
  incomingLotId: string
  evidence?: string
  postedAt?: string
}

export type IncomingLot = {
  id: string
  receiptId: string
  productId: string
  litres: number
  qcStatus: string
  quantities: QuantityAxes
}

export type Tank = {
  id: string
  name: string
  capacityL: number
  usableL: number
  cleaningState: string
  productFamily: string
  contentsL: number
  lotContributions: { lotId: string; litres: number }[]
}

export type Inspection = {
  id: string
  lotId: string
  lotType: 'incoming' | 'finished'
  status: string
  results?: Record<string, number | string>
  disposition?: string
  scopedQty?: number
}

/** One raw / packaging input on a work definition (BOM). */
export type BomInput = {
  productId: string
  /** Qty consumed per output base unit (usually per litre of primary output). */
  qtyPerOutput: number
  uom: string
  /** Optional scrap / loss factor (0.02 = 2%). */
  lossFactor?: number
}

/** One co-product / finished output on a work definition. */
export type BomOutput = {
  productId: string
  /** Share of batch yield (1 = primary full yield). */
  yieldRatio: number
  uom: string
  isPrimary?: boolean
}

export type WorkDefinition = {
  id: string
  /** Primary finished product (first output); kept for list views. */
  productId: string
  version: number
  status: string
  route: string[]
  /** Multi-input BOM — bottles, corks, bulk wine, sugar, etc. */
  inputs: BomInput[]
  /** Multi-output BOM — primary + co-products / by-products. */
  outputs: BomOutput[]
  /** @deprecated display alias — prefer inputs */
  variableMaterials: { name: string; perLitre: number; unit: string; productId?: string }[]
  fixedActivities: string[]
}

export type WorkOrderOutput = {
  productId: string
  plannedQty: number
  actualQty?: number
  uom: string
  finishedLotId?: string
}

export type WorkOrderInput = {
  productId: string
  plannedQty: number
  actualQty?: number
  uom: string
  lotId?: string
}

export type WorkOrder = {
  id: string
  productId: string
  definitionId: string
  definitionVersion: number
  targetLitres: number
  status: string
  /** Product master name, or an operator note for this job. */
  description?: string
  /** Primary output unit from the work definition / product master. */
  uom?: string
  createdAt?: string
  /** Planned / actual multi-input consumption. */
  inputs?: WorkOrderInput[]
  /** Planned / actual multi-output yields. */
  outputs?: WorkOrderOutput[]
  outputBottles?: number
  releasedBottles?: number
  heldBottles?: number
  closedAt?: string
}

export type FinishedLot = {
  id: string
  workOrderId: string
  productId: string
  bottles: number
  qcStatus: string
  quantities: QuantityAxes
}

/** Document line for multi-item requisitions / POs. */
export type ProcurementLine = {
  productId: string
  plannedQty: number
  uom: string
  unitCost?: number
}

export type Account = {
  id: string
  name: string
  type: string
  region: string
  ownerId: string
  creditLimit: number
  terms: string
  tags: string[]
  status: string
}

export type Contact = {
  id: string
  accountId: string
  name: string
  email: string
  role: string
  phone?: string
}

export type Lead = {
  id: string
  name: string
  company: string
  email: string
  status: string
  ownerId: string
  source: string
}

export type Opportunity = {
  id: string
  accountId?: string
  leadId?: string
  name: string
  stage: string
  amount: number
  probability: number
  expectedClose: string
  ownerId: string
  status: string
  /** Set only by Convert to order. Seed OPP-006 may already have historical sales orders. */
  convertedSalesOrderId?: string
}

export type Activity = {
  id: string
  type: 'call' | 'meeting' | 'task' | 'note'
  subject: string
  accountId?: string
  opportunityId?: string
  dueAt?: string
  status: string
  ownerId: string
}

export type Campaign = {
  id: string
  name: string
  status: string
  channel: string
  memberCount: number
  responses: number
}

export type SalesOrder = {
  id: string
  accountId: string
  opportunityId?: string
  status: string
  lines: { productId: string; cases: number; unitPrice: number }[]
  reservedLotId?: string
}

export type Shipment = {
  id: string
  salesOrderId: string
  status: string
  cases: number
  podSigned?: boolean
}

export type Invoice = {
  id: string
  accountId: string
  salesOrderId: string
  amount: number
  paid: number
  status: string
}

export type Asset = {
  id: string
  name: string
  status: string
  location: string
}

export type MaintenanceWo = {
  id: string
  assetId: string
  title: string
  status: string
  priority: string
}

export type DayBoundary = {
  kind: 'calendar' | 'shift'
  timezone: string
  shiftId?: string
}

export type EmployeePayroll = {
  nationalId?: string
  bankAccount?: string
  salary?: number
}

export type Employee = {
  id: string
  name: string
  department: string
  shift: string
  jobId?: string
  linkedUserId?: string
  attendanceOnly?: boolean
  closesDays?: boolean
  dayBoundary?: DayBoundary
  payroll?: EmployeePayroll
}

export type HrJob = {
  id: string
  title: string
  defaultRoleId: string
  dayCloseTemplateId: string
}

export type HrLeaveRequest = {
  id: string
  employeeId: string
  from: string
  to: string
  reason: string
  status: 'requested' | 'approved' | 'rejected' | 'cancelled'
}

export type HrAttendance = {
  id: string
  employeeId: string
  date: string
  kind: 'punch' | 'roster'
  clockIn?: string
  clockOut?: string
  shift?: string
}

export type DayCloseTemplate = {
  id: string
  name: string
  department: string
  lines: Array<{ key: string; label: string }>
}

export type DayCloseSessionStatus = 'open' | 'in_progress' | 'submitted' | 'returned' | 'closed' | 'waived'

export type DayCloseLine = {
  id: string
  sessionId: string
  key: string
  label: string
  sourceType: 'workOrder' | 'pick' | 'qc' | 'roster' | 'template'
  sourceId: string
  expectedQty: number
  actualQty: number
  uom?: string
  expectedAdjustReason?: string
  note?: string
}

export type DayCloseSession = {
  id: string
  employeeId: string
  userId: string
  templateId?: string
  closeUnitKey: string
  closeUnitKind: 'calendar' | 'shift'
  timezone: string
  shiftId?: string
  status: DayCloseSessionStatus
  reviewedBy?: string
  openedAt: string
  submittedAt?: string
  closedAt?: string
  lines: DayCloseLine[]
}

export type AttendanceException = {
  id: string
  employeeId: string
  date: string
  issue: string
  status: string
}

export type ActionItem = {
  id: string
  title: string
  owner: string
  status: string
  dueAt: string
  metricId?: string
}

export type MetricDefinition = {
  id: string
  name: string
  formula: string
  grain: string
  sourcePath: string
}

export type ErpStore = {
  users: User[]
  /** Configurable RBAC role definitions (seeded + admin-managed). */
  roles: RoleDefinition[]
  facilities: Facility[]
  config: TenantConfig
  products: Product[]
  suppliers: Supplier[]
  requisitions: Requisition[]
  purchaseOrders: PurchaseOrder[]
  trips: Trip[]
  receipts: GoodsReceipt[]
  incomingLots: IncomingLot[]
  tanks: Tank[]
  inspections: Inspection[]
  workDefinitions: WorkDefinition[]
  workOrders: WorkOrder[]
  finishedLots: FinishedLot[]
  /** Sample bottle / pack / pallet QR labels for finished lots. */
  unitLabels: UnitLabel[]
  accounts: Account[]
  contacts: Contact[]
  leads: Lead[]
  opportunities: Opportunity[]
  activities: Activity[]
  campaigns: Campaign[]
  salesOrders: SalesOrder[]
  shipments: Shipment[]
  invoices: Invoice[]
  assets: Asset[]
  maintenanceWos: MaintenanceWo[]
  employees: Employee[]
  attendanceExceptions: AttendanceException[]
  hrJobs: HrJob[]
  hrLeaveRequests: HrLeaveRequest[]
  hrAttendance: HrAttendance[]
  dayCloseTemplates: DayCloseTemplate[]
  dayCloseSessions: DayCloseSession[]
  actions: ActionItem[]
  metrics: MetricDefinition[]
  journal: JournalEvent[]
  idempotency: Record<string, string>
}
