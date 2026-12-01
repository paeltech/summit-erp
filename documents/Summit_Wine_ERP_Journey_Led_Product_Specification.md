# SUMMIT WINE ERP
## Journey-Led User Story Maps, User Journey Maps & Operational Workflows

**Version:** 2.1  
**Date:** 26 October 2026  
**Document type:** Product design and functional delivery specification  
**Audience:** Summit Wine management, product owners, UX/UI designers, engineers, QA, and implementation partners  
**Status:** Proposed design for validation; not an approved standard operating procedure

## 1. Purpose and organizing principle

This specification organizes Summit ERP around **three end-to-end business journeys**, rather than disconnected departmental modules. Each journey is a product theme containing the actors, story-map backbone, user stories, workflow, data inputs and outputs, cross-module events, controls, and acceptance scenarios needed to design and deliver working software.

1. **Theme A — Make & Trace:** Supplier dispatch → wine receiving → incoming quality control → tank storage → approved work order → bottling and manual finishing → reconciliation → finished-product QC → finished inventory.
2. **Theme B — Sell & Settle:** Released finished inventory → sales order → reservation → picking → dispatch → customer receipt → invoicing → payment → financial reporting.
3. **Theme C — Run & Improve:** Operational transactions → production costs, quality, maintenance, workforce and sales evidence → dashboards and exceptions → management decisions and improvement actions.

**Design rule:** Every operational fact is recorded at its point of occurrence, posted once, and made available to authorized downstream processes. Quality status, physical location, reservation status, and financial posting are distinct concepts.

### 1.1 Source-grounded operating context

The Summit Wine operational presentations describe a proposed Moshi bottling operation supplied by Dodoma Wine; planning assumptions include approximately 20 trucks with 1,000-litre capacity each, tanks planned at 3,000 litres per brand, Summit Reserve Wine – Red Blend and a white wine in 750 ml bottles, and 12 bottles per case. Summit Noir Forté has a bottle specification awaiting confirmation. Manual labeling and manual TRA stamp application are part of the proposed finishing workflow. Fermentation is outside the stated initial operating scope.

These inputs are **planning assumptions requiring client sign-off**, not verified installed capacities or actual production records. The source presentations' example batch IDs, quantities, dates, and reconciliations are illustrative. Confirm product classifications, tank counts and usable capacities, approved processing routes, quality thresholds, staffing, equipment and compliance obligations before build acceptance.

The supplied CSD product flow and Juice & CSD facility layouts extend Theme A to ingredient-based production, automatic filling and shared processing utilities. See section 13 for the additional route, screens, data and acceptance coverage. The wine examples below remain specific to wine.

### 1.2 Key roles

| Role | Journey participation | Principal authority |
|---|---|---|
| General Manager / CEO | A, B, C | Review performance; approve policy-level exceptions |
| Procurement Officer / Manager | A, C | Source and order approved materials |
| Logistics Coordinator / Driver | A, B | Schedule and record inbound/outbound trips |
| Receiving Clerk / Storekeeper | A, B | Record receipts, stock movements, picks and counts |
| Warehouse Manager | A, B, C | Authorize designated inventory movements and adjustments |
| Production Manager | A, C | Plan work; manage approved work definitions and schedules |
| Production Supervisor / Operator | A, C | Execute assigned work and capture actuals |
| Chemist / QC Officer | A, C | Conduct inspections and recommend dispositions |
| Quality Manager | A, B, C | Authorize scoped quality decisions and containment |
| Sales Representative / Sales Manager | B, C | Manage customers, prices and orders |
| Dispatch Coordinator | B | Confirm shipment and proof-of-delivery workflow |
| Accountant / Finance Manager | B, C | Post and reconcile financial transactions |
| HR Officer / Shift Supervisor | C, A | Manage roster and approved attendance records |
| Maintenance Technician / Manager | C, A | Service equipment; verify return to service |
| System Administrator / Auditor | A, B, C | Configure access; inspect audit evidence |
| Distributor / Consumer | B, optional | View only authorized downstream information |

Approval authorities and segregation-of-duties rules are subject to Summit Wine's approved delegation matrix.

## 2. Shared product architecture and terminology

### 2.1 Shared modules

**Core shared services:** Identity and role-based access, organization and locations, product/material master data, units and conversions, document management, workflow/approvals, event journal, notifications, audit trail, reporting, and integrations.

**Operational domains:** Procurement, inbound logistics, receiving, inventory and tanks, manufacturing execution, quality, product genealogy, sales and CRM, outbound logistics, finance, HR and attendance, maintenance, and analytics.

### 2.2 Identifiers and record boundaries

| Record | Meaning | Must not be confused with |
|---|---|---|
| Supplier lot | Original supplier-side material identity | Individual delivery |
| Delivery / trip | Physical transport event | Supplier lot |
| Incoming lot | Receipt-linked material held by Summit Wine | Production batch |
| Tank content / batch | Composition of wine physically held in tank | Tank asset itself |
| Work definition version | Approved production instructions | Individual work order |
| Work order | Authorized production job | Bottling execution event |
| Bottling run | Actual execution and component consumption | Finished-product lot |
| Finished lot | Defined group of produced units | Case/pallet handling unit |
| Case / pallet ID | Aggregation and handling identity | Finished lot |
| Dispatch | Confirmed shipment event | Customer proof of receipt |
| Tax stamp reference | Controlled stamp identity or allocation | Bottle serial / product lot |

**Quantity model:** Physical on hand, quality-eligible, reserved, available, rejected, damaged and in-transit quantities are represented separately. **Available = eligible released stock − active reservations**, subject to other configured restrictions. A quality status change does not prove a physical transfer; record both events when both occur.

### 2.3 Platform-wide posting controls

- Drafts may be edited by authorized users; confirmed postings are immutable business evidence and corrected by authorized reversal/replacement.
- Posting APIs enforce role, workflow state, inventory availability, unit precision, capacity, quality eligibility and idempotency keys **on the server**.
- Unknown network outcomes are reconciled against the original request ID; do not create replacement movements blindly.
- Offline shop-floor capture is draft-only until the server acknowledges a successful posting.
- Genealogy links are created from confirmed receipt, transformation, packaging and dispatch events—not free-text claims.
- Every important event records actor, time, facility, source document, affected quantity, before/after status where relevant, and correction linkage.
- All financial journals balance; accounting policy and posting points must be approved before activation.

## 3. Theme A — MAKE & TRACE

### 3.1 Theme objective and success definition

**Business outcome:** Summit Wine can demonstrate what wine and materials were received, how they were stored and consumed, what was bottled, what passed quality control, and what finished inventory exists—with traceable evidence and reconciled quantities.

**Success indicators:** Receiving variance rate, inventory accuracy, percentage of batches fully reconciled, yield, held/rejected output, work-order cycle time, time to trace a lot backward or forward, and number of unexplained genealogy gaps.

### 3.2 Theme A story-map backbone and release slices

| User activity (backbone) | MVP / Release 1 — must work end to end | Release 2 — operational depth | Release 3 — optimization |
|---|---|---|---|
| Prepare masters | Products, units, supplier, material lots, tanks, locations, BOM/work definition version | Controlled artwork and packaging revisions | Master-data governance metrics |
| Plan supply | Expected delivery, vehicle, supplier lot and planned litres | Arrival scheduling against usable tank capacity | ETA integrations |
| Receive wine | Delivery verification, actual litres, discrepancy, receipt lot and QC hold | Supplier claims and tolerance workflows | Connected measuring devices |
| Inspect and store | Incoming inspection, scoped approval, tank compatibility/capacity, confirmed transfer | Tank cleaning logs, mixed-lot composition | Sensors and automated checks |
| Plan production | Work definition, BOM scaling, work order, availability checks | Scheduling by shift/equipment | Finite capacity optimization |
| Execute bottling | Start/stop, wine and component consumption, output, manual labels and stamps | Downtime, operator-level finishing stations | Equipment telemetry |
| Reconcile | Wine balance, packaging balance, losses, holds, approval | Standard vs actual cost and variance causes | Automated exception analysis |
| Release finished stock | Finished lot, inspection, partial/full release, stock eligibility | Case/pallet aggregation and rework | Unit-level serialization |
| Trace | Backward/forward lot graph and chronological evidence | Customer shipment links and recall case | Consumer scans where verifiable |

### 3.3 Theme A role-based journey maps

#### A-J1 — Receiving clerk: supplier truck to quarantined lot

| Stage | Goal and action | Screen / touchpoint | Friction to eliminate | System output |
|---|---|---|---|---|
| Prepare | Review expected trucks | Inbound arrivals queue | Unexpected deliveries | Expected delivery details |
| Check in | Select vehicle, driver and supplier dispatch | Arrival form | Re-entering known information | Arrival event |
| Measure | Enter actual litres and evidence | Receipt measurement | Manual variance arithmetic | Difference and exception |
| Register | Confirm receipt and incoming lot | Goods receipt review | Ambiguous lot identifiers | Lot on QC hold |
| Handoff | Send lot to laboratory queue | Receipt detail | Informal phone/email handoffs | Inspection task |

**Experience target:** A short, guided receiving flow that defaults to a quality hold and makes discrepancies impossible to overlook.

#### A-J2 — Chemist / Quality Manager: incoming and finished QC

| Stage | Action | Screen | Friction | Output |
|---|---|---|---|---|
| Queue | Find pending inspection | Quality workbench | Missed samples | Assigned inspection |
| Test | Record product-specific values | Structured test form | Paper results | Signed result set |
| Assess | Compare against approved limits | Specification comparison | Manual interpretation | Pass/hold/fail recommendation |
| Approve | Authorize a specific quantity | Scoped disposition screen | Blanket lot release | Eligible and held balances |
| Investigate | Record nonconformance and actions | Quality case | Lost evidence | Linked CAPA / reinspection |

**Experience target:** No release without required evidence, current specification version, authorized approver and precise quantity scope.

#### A-J3 — Production manager: demand to closed work order

| Stage | Action | Screen | Friction | Output |
|---|---|---|---|---|
| Plan | Select SKU and target | Production planning | Fragmented availability | Proposed production plan |
| Validate | Check wine, materials, tank, equipment and staff | Readiness panel | Hidden shortages | Blockers or ready state |
| Authorize | Submit work order from approved version | Work-order review | Version drift | Released work order |
| Monitor | Track bottling, finishing and rejects | Live execution view | Delayed updates | Progress and exceptions |
| Reconcile | Review litres, units, stamps and materials | Reconciliation workspace | Manual spreadsheets | Variance explanations |
| Close | Approve completed job | Closure checklist | Incomplete evidence | Closed work order; QC independent |

#### A-J4 — Production operator: work order to recorded output

| Stage | Action | Touchpoint | Friction | Output |
|---|---|---|---|---|
| Identify | Open assigned job | Shop-floor task list | Wrong job selected | Authorized job context |
| Prepare | Confirm equipment and inputs | Readiness checklist | Missing prerequisites | Start authorization |
| Execute | Record start, consumption and bottles | Large touch-friendly form | Excess typing | Execution events |
| Finish | Record labels, stamps, cartons, rejects | Finishing station | Unaccounted packaging | Component ledger |
| Submit | Review actuals and exceptions | Run summary | Lost shift handover | Supervisor review task |

### 3.4 Theme A epics and prioritized user stories

| Story ID | Epic | User story | Priority | Key acceptance condition |
|---|---|---|---|---|
| A-001 | Master data | As an administrator, I can configure each wine SKU and packaging specification. | P0 | SKU, fill size, units and effective versions validated |
| A-002 | Supplier | As procurement, I can record Dodoma Wine and approved purchase documents. | P0 | Supplier and purchase references linked |
| A-003 | Logistics | As logistics, I can schedule truck trips with planned load and ETA. | P0 | Capacity and trip identity stored |
| A-004 | Receiving | As receiving, I can reconcile dispatched vs measured litres. | P0 | Difference computed and evidenced |
| A-005 | Receiving | As receiving, I can post an incoming lot under QC hold. | P0 | No available-for-production stock created |
| A-006 | Quality | As a chemist, I can record product-specific incoming test results. | P0 | Required fields, limits and version captured |
| A-007 | Quality | As a Quality Manager, I can approve or hold a defined quantity. | P0 | Approved amount cannot exceed eligible scope |
| A-008 | Tank | As a supervisor, I can see tank physical volume and free usable capacity. | P0 | Tank balances reconciled with posted movements |
| A-009 | Tank | As an authorized operator, I can transfer wine into an eligible tank. | P0 | Server checks capacity, compatibility and QC |
| A-010 | Genealogy | As quality, I can see all receipt lots contributing to a tank batch. | P0 | Mixing preserves source quantity links |
| A-011 | Production | As a manager, I can maintain versioned approved work definitions. | P0 | Work order retains exact effective version |
| A-012 | Production | As a manager, I can plan quantities and calculate variable materials. | P0 | 750 ml and 12/case conversion correctly handled |
| A-013 | Production | As a manager, I can create, approve and release work orders. | P0 | Materials and readiness checked before release |
| A-014 | Execution | As an operator, I can record bottling run inputs and output. | P0 | Consumption references material and wine lots |
| A-015 | Finishing | As a finishing operator, I can record labels, stamps and cartons used. | P0 | Issued/used/damaged/returned reconciled |
| A-016 | Reconciliation | As a supervisor, I can reconcile litres, bottles and components. | P0 | Variances require disposition before closure |
| A-017 | Finished QC | As quality, I can release part of a finished lot. | P0 | Only released less reserved becomes available |
| A-018 | Genealogy | As quality, I can trace a finished lot backward and supplier lot forward. | P0 | Confirmed evidence links navigable |
| A-019 | Corrections | As an approver, I can reverse an incorrect posted movement. | P0 | Original record preserved; stock recalculated |
| A-020 | Inventory | As warehouse, I can record case and pallet composition. | P1 | Aggregation supports split and repack events |
| A-021 | Quality | As quality, I can manage nonconformance and rework. | P1 | Holds and custody movements distinct |
| A-022 | Costing | As finance, I can analyze actual batch cost and yield variance. | P1 | Planned vs actual and output-adjusted variance distinct |
| A-023 | Traceability | As quality, I can open a recall investigation and containment task. | P1 | Affected quantities and locations listed |
| A-024 | Serialization | As authorized staff, I can link bottle IDs to lots and stamp records where approved. | P2 | Uniqueness and scan events validated |

### 3.5 Theme A workflow: supplier dispatch to finished inventory

```mermaid
flowchart TD
  A[Approved supplier dispatch / planned trip] --> B[Truck arrival and quantity measurement]
  B --> C{Difference within approved tolerance?}
  C -- No --> D[Create discrepancy / claim case]
  C -- Yes --> E[Post actual receipt]
  D --> E
  E --> F[Incoming lot: QC HOLD]
  F --> G[Record incoming QC]
  G --> H{Scoped QC release?}
  H -- No --> I[Hold / reject / investigate]
  H -- Yes --> J{Tank eligible, clean and capacity sufficient?}
  J -- No --> K[Block transfer; resolve constraint]
  J -- Yes --> L[Post tank transfer and source genealogy]
  L --> M[Create work order from approved definition]
  M --> N{Materials, staff, equipment, pre-bottling QC ready?}
  N -- No --> O[Resolve shortages / approvals]
  N -- Yes --> P[Release and execute bottling run]
  P --> Q[Record wine, bottles, closures, labels, stamps]
  Q --> R[Reconcile consumption, losses and output]
  R --> S{Variances resolved and approved?}
  S -- No --> T[Exception investigation / adjustment approval]
  T --> R
  S -- Yes --> U[Complete / close work order]
  U --> V[Finished lot on QC HOLD]
  V --> W[Finished QC decision by quantity]
  W --> X[Released stock available less reservations]
  W --> Y[Held / rejected / rework quantities]
```

**Important state independence:** Work-order closure, finished-goods creation, and finished-goods QC release are separate transactions. The source documents use examples such as 3,000 L issued, 2,970 L filled, 15 L samples and 15 L loss, yielding 3,960 theoretical 750 ml bottles; 3,924 released and 36 held. These are illustrative test fixtures, not live Summit Wine production figures.

### 3.6 Theme A transaction contracts

| Step | Trigger and initiator | Required inputs | Confirmed outputs / events | Blocking conditions |
|---|---|---|---|---|
| Trip | Logistics schedules | Vehicle, driver, supplier, planned volume, lot | `TripScheduled` | Invalid capacity / duplicate active assignment |
| Receipt | Receiving confirms measurement | Trip, supplier lot, actual litres, documents | `ReceiptPosted`, `IncomingLotCreated` | Missing identity, invalid unit, duplicate request |
| Incoming QC | Quality authorizes scoped result | Lot, sample, tests, quantity, approver | `QualityDispositionPosted` | Missing test evidence / approval |
| Tank transfer | Authorized store/production role posts | Source lot, tank, litres, cleaning state | `StockMovementPosted`, `TankCompositionUpdated` | Capacity, compatibility, hold |
| Work-order release | Production approver authorizes | SKU, version, plan, resources | `WorkOrderReleased`, reservations | Missing approved definition or inputs |
| Bottling | Operator records execution | Work order, run, lots, consumption, units | `RunConsumptionPosted`, `OutputRecorded` | Wrong work order / held material |
| Reconciliation | Supervisor approves | Actual litres, materials, losses, returns | `RunReconciled` | Unexplained variance / incomplete evidence |
| Finished QC | Quality Manager disposes quantity | Lot, results, scoped quantity | `FinishedLotDispositionPosted` | Insufficient eligible quantity |
| Finished inventory | Warehouse accepts posted output | Lot, quantity, location | `FinishedStockPosted` | Unconfirmed output or duplicate posting |

### 3.7 Theme A acceptance tests

- **A-UAT-01:** Receive 995 L against 1,000 L dispatch: receipt posts 995 L on hold, records 5 L difference, and does not make wine eligible for production.
- **A-UAT-02:** Attempt 1,500 L into tank with 1,000 L free capacity: server rejects with no movement.
- **A-UAT-03:** Combine three eligible 1,000 L incoming lots: source quantities remain independently traceable.
- **A-UAT-04:** Attempt bottling before pre-bottling approval: execution blocked.
- **A-UAT-05:** Create work order from version 2, then approve version 3: existing order still points to version 2.
- **A-UAT-06:** Record 3,960 completed bottles; release 3,924 and hold 36: sales availability excludes held quantity.
- **A-UAT-07:** Reconcile bottles and tax stamps across issued, used, damaged and returned quantities.
- **A-UAT-08:** Retry identical stock transfer after timeout: exactly one posting exists.
- **A-UAT-09:** Reverse erroneous posting: original remains visible and replacement is auditable.
- **A-UAT-10:** Trace finished lot backward to all contributing wine and packaging lots.

## 4. Theme B — SELL & SETTLE

### 4.1 Theme objective and success definition

**Business outcome:** Summit Wine can convert quality-released inventory into accurately priced and fulfilled customer orders, confirm custody transfer, collect payments and report financial results while preserving dispatch genealogy.

**Success indicators:** Order fill rate, on-time-in-full delivery, order-to-dispatch cycle time, invoice accuracy, receivables aging, collection cycle, returns, and dispatched-lot trace completeness.

### 4.2 Theme B story-map backbone and release slices

| Backbone | Release 1 foundation | Release 2 enterprise workflow | Release 3 expansion |
|---|---|---|---|
| Customer | Basic customer master and delivery address | Credit terms, contact history, account ownership | Distributor self-service |
| Quote / order | Product, price and quantity order entry | Quotation, discount approvals, credit checks | Promotions and field sales |
| Allocate | Available released stock lookup | Lot-aware reservation and expiry rules | Advanced allocation |
| Fulfill | Warehouse pick and dispatch record | Case/pallet scans, vehicle assignment | Route optimization |
| Deliver | Customer and shipment record | Signed proof of delivery, shortages and returns | Partner proof-of-delivery integration |
| Invoice | Order and dispatch financial reference | Approved invoice and tax workflow | Automated e-invoicing integrations |
| Collect | Payment recording | Allocation, aging and bank reconciliation | Automated matching |
| Review | Sales volume and basic outstanding balances | Margin, collections, returns and channel reports | Demand prediction |

### 4.3 Theme B role-based journey maps

#### B-J1 — Sales representative: customer inquiry to approved order

| Stage | User intent | Touchpoint | Friction | System support |
|---|---|---|---|---|
| Qualify | Understand customer need | CRM customer profile | Fragmented history | Account timeline |
| Price | Quote correct product and terms | Price list / quotation | Unauthorized discount | Pricing rules and approvals |
| Promise | Check stock availability | Availability lookup | Overselling | Released-minus-reserved stock |
| Order | Submit order | Sales order form | Re-entry and errors | Guided SKU entry |
| Follow | Monitor fulfillment | Order timeline | Unclear status | Milestone notifications |
| Resolve | Handle complaint or return | Customer case | Missing lot evidence | Link shipment and genealogy |

#### B-J2 — Warehouse / dispatch coordinator: reservation to proof of delivery

| Stage | Action | Touchpoint | Risk | Evidence |
|---|---|---|---|---|
| Allocate | Review approved reservation | Fulfillment queue | Held stock selected | Eligible lot reservation |
| Pick | Pick cases/bottles | Pick list / scanner | Wrong SKU or lot | Confirmed pick |
| Pack | Aggregate handling units | Case/pallet interface | Broken aggregation links | Contents ledger |
| Ship | Confirm vehicle, driver and loaded quantity | Dispatch form | Double issue | Posted dispatch and inventory movement |
| Deliver | Capture accepted and rejected quantity | POD form | Dispatch treated as receipt | Separate delivery confirmation |
| Return | Process exceptions | Returns workflow | Uncontrolled stock re-entry | Return lot and QC status |

#### B-J3 — Accountant: invoice to reconciled collection

| Stage | Action | Touchpoint | Risk | Output |
|---|---|---|---|---|
| Verify | Review fulfilled order | Billing queue | Billing incorrect quantity | Approved billable basis |
| Invoice | Issue invoice | Invoicing form | Wrong tax treatment | Posted invoice |
| Track | Monitor due date | AR aging | Overdue balance hidden | Collection queue |
| Collect | Record receipt | Payment form | Unallocated payments | Customer ledger allocation |
| Reconcile | Match bank settlement | Bank reconciliation | Duplicate receipts | Cleared bank and AR records |
| Report | Review period | Finance dashboard | Misaligned operations | Reconciled sales / AR reporting |

### 4.4 Theme B epics and prioritized user stories

| Story ID | Epic | User story | Priority | Key acceptance condition |
|---|---|---|---|---|
| B-001 | CRM | As sales, I can create and update a customer account with delivery details. | P1 | Unique customer, contact and terms validated |
| B-002 | Pricing | As sales, I can quote from an effective price list. | P1 | Price version and currency stored |
| B-003 | Approvals | As a manager, I can approve exceptional discounts and credit terms. | P1 | Approval before order release |
| B-004 | Orders | As sales, I can create a sales order with SKUs and requested quantities. | P1 | Unique order, line totals, requested date |
| B-005 | Availability | As sales, I can see only sale-eligible available quantities. | P1 | Held and reserved stock excluded |
| B-006 | Reservations | As fulfillment, I can reserve released lots for an approved order. | P1 | Reservation atomic and lot-aware |
| B-007 | Picking | As warehouse, I can pick and confirm exact finished lots. | P1 | Pick cannot exceed reservation/eligibility |
| B-008 | Packaging | As warehouse, I can scan or record case/pallet contents. | P1 | Split/repack history preserved |
| B-009 | Dispatch | As logistics, I can confirm shipment to a named customer. | P1 | Dispatch event posts stock movement once |
| B-010 | Delivery | As logistics, I can capture accepted quantity and POD separately. | P1 | Short/damaged delivery becomes exception |
| B-011 | Invoicing | As accounting, I can create a compliant invoice at approved posting point. | P1 | Source order/dispatch link and tax logic |
| B-012 | AR | As finance, I can allocate payments to open invoices. | P1 | No over-allocation without explicit credit handling |
| B-013 | Returns | As customer service, I can link complaint/return to shipment and lot. | P1 | Returned stock quarantined pending disposition |
| B-014 | Reporting | As sales management, I can review sales, orders and fill rate. | P1 | Metric definitions and filters visible |
| B-015 | Credit | As finance, I can enforce customer credit holds. | P2 | Override controlled and audited |
| B-016 | Distributor | As distributor, I can view my authorized orders and deliveries. | P2 | Tenant/customer data isolation |
| B-017 | Consumer | As consumer, I can scan a product code for approved information. | P2 | Scan does not falsely assert verified final ownership |

### 4.5 Theme B workflow: released stock to collected revenue

```mermaid
flowchart TD
  A[Customer inquiry / demand] --> B[Customer, price and credit validation]
  B --> C{Approval required?}
  C -- Yes --> D[Sales / finance authorization]
  C -- No --> E[Approve sales order]
  D --> E
  E --> F{Released stock available?}
  F -- No --> G[Backorder / request production / revise promise]
  F -- Yes --> H[Reserve eligible lots]
  H --> I[Pick and verify lot / case / pallet]
  I --> J{Pick accurate and stock still eligible?}
  J -- No --> K[Resolve mismatch / hold]
  J -- Yes --> L[Confirm dispatch and vehicle]
  L --> M[Post stock decrement and genealogy link]
  M --> N[Customer delivery / proof of receipt]
  N --> O{Full acceptance?}
  O -- No --> P[Shortage / damage / return case]
  O -- Yes --> Q[Invoice at approved fiscal posting point]
  P --> Q
  Q --> R[Record payment and allocate to invoice]
  R --> S[Bank reconciliation]
  S --> T[AR, revenue and margin reports]
```

**Boundary:** Dispatch proves transfer from Summit's recorded stock; proof of delivery separately proves customer receipt. Shipment to a distributor does **not** identify every final consumer. Consumer-level claims require additional verified downstream sales or scan data.

### 4.6 Theme B transaction contracts

| Step | Inputs | Outputs / events | Cross-module effects | Key control |
|---|---|---|---|---|
| Customer setup | Customer identity, contacts, terms | `CustomerCreated` | CRM / finance | Duplicate and access checks |
| Order approval | SKU, quantity, price, customer, terms | `SalesOrderApproved` | CRM / sales | Discount/credit authorization |
| Reservation | Order lines, finished lots | `StockReserved` | Inventory | Only released unreserved stock |
| Pick | Reservation, location, case/pallet IDs | `PickConfirmed` | Warehouse / genealogy | Correct lot and quantity |
| Dispatch | Vehicle, recipient, lot quantities | `DispatchPosted` | Inventory / genealogy | Idempotent stock decrement |
| POD | Delivered/accepted/rejected quantities, signature | `DeliveryConfirmed` | Sales / logistics | Separate from dispatch |
| Invoice | Approved billable quantities, tax codes | `InvoicePosted` | Finance / AR | Fiscal compliance and balanced journal |
| Payment | Customer, amount, method, references | `PaymentRecorded` | AR / bank | Prevent duplicate allocation |
| Return | Original shipment, reason, units | `ReturnReceived` | Inventory / QC / finance | Quarantine until disposition |

### 4.7 Theme B acceptance tests

- **B-UAT-01:** Order quantity exceeds available released stock: no silent over-reservation; backorder or revised promise shown.
- **B-UAT-02:** A held lot exists alongside released stock: only released quantity can be allocated.
- **B-UAT-03:** Dispatch confirmed twice due to retry: inventory decreases once.
- **B-UAT-04:** Customer receives fewer cases than dispatched: discrepancy and POD retained; billing/credit follows approved policy.
- **B-UAT-05:** Returned product re-enters inventory on hold, linked to original shipment.
- **B-UAT-06:** Partial payment reduces the correct invoice balance; bank reconciliation does not duplicate cash.
- **B-UAT-07:** Forward trace from supplier lot identifies recorded dispatch customers and unshipped stock, without claiming unknown consumers.

## 5. Theme C — RUN & IMPROVE

### 5.1 Theme objective and success definition

**Business outcome:** Management and support departments can translate trusted operational records into staffing, maintenance, cost, quality and commercial decisions, with clear ownership of exceptions and measurable improvement.

**Success indicators:** Data completeness, timely approvals, equipment uptime, preventive maintenance compliance, attendance exception rate, batch cost variance, gross margin, QC incident closure time, dashboard freshness, and corrective-action completion.

### 5.2 Theme C story-map backbone and release slices

| Backbone | Release 1 | Release 2 | Release 3 |
|---|---|---|---|
| Capture evidence | Event log, operational exceptions, basic KPI source records | Departmental dashboards | Automated telemetry |
| Cost | Material issues and cost references | Standard/actual batch costing, overhead, ledger | Scenario analysis |
| Quality improve | Holds and inspection history | Nonconformance, CAPA and trending | Predictive quality insights |
| Maintain | Asset master and fault record | Preventive maintenance, spare parts and downtime | Condition-based maintenance |
| Staff | Employee master and shift assignment | Biometric attendance integration, leave, payroll inputs | Workforce optimization |
| Monitor | Production and inventory dashboard | Finance, sales, QC and equipment dashboards | Predictive forecasts |
| Decide | Assigned exceptions and action log | Management review cadence, owners and due dates | Automated recommendations |

### 5.3 Theme C role-based journey maps

#### C-J1 — General Manager: exception to action

| Stage | Action | Touchpoint | Friction | Expected result |
|---|---|---|---|---|
| Review | Scan executive dashboard | Cross-functional KPI overview | Conflicting spreadsheets | Shared KPI definitions |
| Investigate | Drill into a production or sales variance | KPI detail → source transactions | No supporting evidence | Traceable calculation |
| Decide | Assign corrective action | Management action panel | Informal follow-up | Owner and deadline |
| Monitor | Review progress | Exception and action queue | Stale status | Escalation and status history |
| Learn | Compare periods and outcomes | Trend dashboard | No baseline | Measured improvement |

#### C-J2 — Maintenance technician: fault to equipment release

| Stage | Action | Touchpoint | Friction | Output |
|---|---|---|---|---|
| Receive | Review assigned fault | Maintenance queue | Missing severity | Prioritized work order |
| Diagnose | Review equipment history | Asset record | Lost repair history | Fault assessment |
| Repair | Record labor and spare parts | Maintenance execution | Untracked parts | Costed work evidence |
| Verify | Submit completed checks | Verification form | Premature return to service | Supervisor sign-off |
| Release | Restore equipment availability | Asset status | Production scheduling mismatch | `AssetAvailable` event |

#### C-J3 — HR officer: shift to approved payroll inputs

| Stage | Action | Touchpoint | Friction | Output |
|---|---|---|---|---|
| Plan | Publish roster | Shift calendar | Unclear staffing | Shift assignments |
| Capture | Import device attendance | Attendance queue | Device sync gaps | Matched punch events |
| Review | Resolve exceptions | Attendance review | Unexplained edits | Audited correction |
| Approve | Finalize hours and overtime | Approval screen | Unapproved overtime | Approved payroll inputs |
| Report | Analyze attendance | HR dashboard | Inconsistent totals | Workforce KPI |

#### C-J4 — Finance Manager: production evidence to product margin

| Stage | Action | Touchpoint | Friction | Output |
|---|---|---|---|---|
| Gather | Review material, labor and overhead evidence | Costing workbench | Missing cost sources | Batch cost components |
| Calculate | Compare standard and actual | Variance view | Wrong denominator | Unit cost and output-adjusted variance |
| Reconcile | Review inventory and GL entries | Finance reconciliation | Operational/ledger mismatch | Balanced postings |
| Analyze | Review SKU/customer profitability | Margin dashboard | Unclear cost basis | Decision-ready margin |
| Act | Propose price or process changes | Management action log | No follow-through | Owned improvement task |

### 5.4 Theme C epics and prioritized user stories

| Story ID | Epic | User story | Priority | Key acceptance condition |
|---|---|---|---|---|
| C-001 | Assets | As maintenance, I can register equipment, location and status. | P1 | Unique asset and maintenance history |
| C-002 | Faults | As an operator, I can report equipment faults from a work order. | P1 | Fault linked to run, asset and downtime |
| C-003 | Maintenance | As a manager, I can schedule preventive maintenance. | P1 | Due tasks and accountable owner generated |
| C-004 | Repairs | As a technician, I can record parts, labor and checks. | P1 | Spare stock and cost references updated |
| C-005 | Availability | As production, I can see equipment blocked for maintenance. | P1 | Unavailable asset cannot be assigned without override |
| C-006 | Workforce | As HR, I can manage employees, departments and shift rosters. | P1 | Shift assignments and status auditable |
| C-007 | Attendance | As HR, I can import biometric device events and resolve exceptions. | P1 | Employee matching and duplicate protection |
| C-008 | Payroll | As payroll, I can receive approved hours and overtime. | P1 | Only approved time records exported |
| C-009 | Costing | As finance, I can calculate material and conversion cost by batch. | P1 | Cost components reconcile to approved policy |
| C-010 | Costing | As finance, I can distinguish spend variance from output-adjusted variance. | P1 | Formulas and actual output visible |
| C-011 | Accounting | As accounting, I can reconcile stock valuation with posted journals. | P1 | Differences surfaced with source references |
| C-012 | Quality | As quality, I can investigate nonconformance and track CAPA. | P1 | Containment, owner, evidence and verification |
| C-013 | Dashboards | As management, I can view KPIs with source drill-down. | P1 | Each KPI has owner, definition and freshness |
| C-014 | Alerts | As a manager, I can receive critical exception notifications. | P1 | Alerts are deduplicated and actionable |
| C-015 | Decisions | As management, I can assign and track improvement actions. | P1 | Owner, due date, outcome and audit trail |
| C-016 | Compliance | As authorized staff, I can retain tax-stamp and certification evidence. | P1 | Evidence linked to relevant lot/run/period |
| C-017 | Forecasting | As management, I can model demand and capacity scenarios. | P2 | Assumptions explicitly labeled |
| C-018 | Integration | As IT, I can connect supported attendance and equipment devices. | P2 | Device compatibility and error recovery tested |

### 5.5 Theme C workflow: evidence to management action

```mermaid
flowchart TD
  A[Confirmed operational transactions] --> B[Event journal and validated data model]
  B --> C[Quality, production, sales, finance, HR, maintenance metrics]
  C --> D[Calculate KPIs with published definitions]
  D --> E{Threshold or exception?}
  E -- No --> F[Update role-specific dashboards]
  E -- Yes --> G[Open exception with source evidence]
  G --> H[Assign owner and severity]
  H --> I[Investigate cause and choose action]
  I --> J[Execute corrective / improvement task]
  J --> K[Verify outcome against baseline]
  K --> L{Resolved?}
  L -- No --> I
  L -- Yes --> M[Close action with evidence]
  M --> F
```

### 5.6 Theme C sub-workflows

**Maintenance:** Fault or due date → maintenance work order → equipment unavailable if required → technician assignment → parts issue → repair/checklist → verification → equipment available → downtime and cost reporting.

**Attendance:** Shift roster → device event import → employee matching → late/missing/duplicate event exception → authorized correction → approved time and overtime → payroll inputs → labor-cost allocation under approved policy.

**Finance:** Procurement, stock, production, dispatch and invoice postings → costing and journals → reconciliation → period close controls → financial reports and SKU margins. Tax treatment, invoice timing, cost capitalization and valuation require approved accounting policies.

**Quality improvement:** Detection → affected-scope identification → quality hold → physical containment when necessary → root-cause investigation → approved disposition/rework → reinspection → CAPA verification → authorized closure.

### 5.7 Theme C data and event contracts

| Source | Required data | Downstream output | Exception to surface |
|---|---|---|---|
| Production | Work order, actual output, losses, labor and run time | Yield, cycle time, batch costs | Unreconciled consumption |
| Quality | Test result, specification version, quantity disposition | Hold rate, release lead time | Missing authorization |
| Maintenance | Asset, downtime, repair parts and labor | Availability, maintenance spend | Overdue PM / critical fault |
| HR | Shift, matched punch events, approved corrections | Attendance and payroll inputs | Missing/duplicate punches |
| Sales | Orders, dispatched quantities, returns, price | Revenue, fill rate, margin | Late delivery / returns spike |
| Finance | Journals, invoices, payments, cost allocations | AR, cash, profitability | Unbalanced or unmatched records |
| Compliance | Stamp issuance/use/return, approvals, certification evidence | Audit-ready register | Unreconciled controlled materials |

### 5.8 Theme C acceptance tests

- **C-UAT-01:** Equipment fault blocks assignment to a new production run where policy requires it.
- **C-UAT-02:** Maintenance work order records parts issue and return-to-service verification.
- **C-UAT-03:** Duplicate attendance import does not double-count hours.
- **C-UAT-04:** Manual attendance correction preserves original event and approver.
- **C-UAT-05:** Batch costing separates total spending variance from output-adjusted standard cost variance.
- **C-UAT-06:** Dashboard production yield drills down to reconciled run quantities.
- **C-UAT-07:** A critical quality exception creates an owned action and cannot be closed without verification.
- **C-UAT-08:** Inventory valuation differences against accounting records are identified and reviewable.

## 6. Cross-theme integration and handoffs

| Handoff | From → To | Record / event | Rule |
|---|---|---|---|
| Supplier receipt | A → C | Receipt and cost reference | Receipt is on QC hold, regardless of invoice status |
| Production readiness | C → A | Equipment/shift availability | Unavailable assets or unapproved staffing constraints flagged |
| Finished QC release | A → B | Scoped `FinishedLotDispositionPosted` | Only released unreserved units can sell |
| Finished lot genealogy | A → B | Lot, case, pallet IDs | Shipment must preserve contents relationships |
| Customer complaint | B → A | Complaint, shipment, lot | Trace investigation and hold can be initiated |
| Production costs | A → C | Material consumption, output, losses | Cost calculation uses confirmed actuals |
| Dispatch and invoice | B → C | Shipment and invoice posting | Accounting event follows approved fiscal policy |
| Collection | B → C | Allocated payment and bank reference | AR and cash reconcile |
| Management action | C → A/B | Exception, owner and task | Action outcome references source business record |

### 6.1 Unified event sequence

```mermaid
sequenceDiagram
  participant L as Logistics/Receiving
  participant Q as Quality
  participant I as Inventory/Tanks
  participant P as Production
  participant S as Sales/Dispatch
  participant F as Finance
  participant D as Dashboards
  L->>I: Post receipt (actual litres, supplier lot)
  I->>Q: Create incoming inspection / QC hold
  Q->>I: Approve scoped wine quantity
  I->>P: Confirm tank transfer and source composition
  P->>I: Reserve / consume approved material lots
  P->>Q: Create finished lot on hold
  Q->>I: Release finished quantity
  I->>S: Publish available released stock
  S->>I: Reserve, pick, dispatch confirmed lots
  S->>F: Invoice and payment events
  I-->>D: Stock and genealogy events
  P-->>D: Yield and reconciliation events
  Q-->>D: Quality events
  F-->>D: Financial events
```

## 7. Shared state machines and decision rules

### 7.1 Purchase order
`Draft → Submitted → Approved → Issued → Partially Received / Received → Closed`, with `Rejected`, `Cancelled` and approved amendment paths.

### 7.2 Incoming lot
`Received on Hold → Under Inspection → Released / Partially Released / Held / Rejected`; released quantities may subsequently be `Reserved`, `Transferred` or `Consumed`. Physical location and quality state are separately maintained.

### 7.3 Work definition
`Draft → Review → Approved → Effective → Superseded / Retired`. An approved work order stores the immutable work-definition version.

### 7.4 Work order
`Draft → Validating → Awaiting Approval → Released → In Progress → Production Completed → Reconciliation Review → Closed`, with `Blocked`, `Cancelled` and authorized reversal paths. **Closed does not mean quality released.**

### 7.5 Finished lot
`Created on Hold → Inspection → Released / Partially Released / Held / Rejected / Rework`. Quantities may coexist in multiple dispositions.

### 7.6 Sales order
`Draft → Submitted → Approved → Allocated / Partially Allocated → Picked → Dispatched → Delivered / Partially Delivered → Invoiced → Settled / Closed`, with `On Hold`, `Cancelled`, `Returned` and dispute paths. Fiscal invoice timing may precede delivery under approved policy; configure rather than hard-code this sequence.

### 7.7 Maintenance work order
`Reported / Scheduled → Assigned → In Progress → Pending Verification → Completed → Closed`, with `Blocked` and `Reopened` paths.

## 8. Interface map and screen inventory

| Screen ID | Journey | Primary users | Core actions / widgets |
|---|---|---|---|
| UI-A01 | A | Logistics | Incoming trip calendar, dispatch records, arrival registration |
| UI-A02 | A | Receiving | Quantity reconciliation, supplier documents, lot creation |
| UI-A03 | A | Quality | Incoming/pre-bottling/finished inspection queue and test forms |
| UI-A04 | A | Warehouse/production | Tank board: physical litres, eligibility, capacity, cleaning |
| UI-A05 | A | Production manager | Production plan, BOM calculation, shortages, calendar |
| UI-A06 | A | Production manager | Work-definition editor with version approval |
| UI-A07 | A | Supervisor/operator | Work-order task list and shop-floor execution |
| UI-A08 | A | Finishing operator | Bottles, closures, labels, tax stamps, cartons, damage/returns |
| UI-A09 | A | Supervisor | Reconciliation and closure checklist |
| UI-A10 | A | Quality | Finished-lot scoped release / hold |
| UI-A11 | A/B | Quality/auditor | Genealogy search, graph, transaction history, recall scope |
| UI-B01 | B | Sales | Customer account, contacts, history and complaints |
| UI-B02 | B | Sales | Quotation/order entry, pricing and availability |
| UI-B03 | B | Warehouse | Allocation, picking and handling-unit confirmation |
| UI-B04 | B | Logistics | Dispatch, vehicle, customer POD and discrepancy |
| UI-B05 | B | Finance | Invoice, AR, payment allocation and reconciliation |
| UI-C01 | C | Maintenance | Asset register, faults, preventive maintenance, spares |
| UI-C02 | C | HR | Employee, roster, attendance exception, payroll export |
| UI-C03 | C | Finance | Batch costing, inventory/GL reconciliation, period close |
| UI-C04 | C | Management | KPI overview, drill-down, exceptions and action owners |
| UI-S01 | Shared | Administrator | Users, roles, approval policies, products, units, locations |

**UX standards:** Role-specific home pages; visible quality/approval badges as plain status text; large controls for shop-floor use; persistent source-document links; predictable save-as-draft vs confirm-post distinction; clear validation errors; search by all major identifiers; accessible keyboard/mobile layouts; timestamps and units displayed consistently.

## 9. Data model outline

**Foundational entities:** `Organization`, `Facility`, `Location`, `User`, `Role`, `Permission`, `ApprovalPolicy`, `Product`, `SKU`, `Material`, `Unit`, `Supplier`, `Customer`, `Document`, `AuditEvent`.

**Theme A:** `PurchaseOrder`, `SupplierLot`, `Trip`, `Delivery`, `GoodsReceipt`, `IncomingLot`, `QualitySpecificationVersion`, `Inspection`, `QualityDisposition`, `Tank`, `TankContentComponent`, `StockMovement`, `WorkDefinitionVersion`, `BOMLine`, `WorkOrder`, `BottlingRun`, `RunConsumption`, `RunOutput`, `Reconciliation`, `FinishedLot`, `HandlingUnit`, `HandlingUnitContents`, `GenealogyEdge`, `Nonconformance`.

**Theme B:** `PriceListVersion`, `SalesOrder`, `SalesOrderLine`, `Reservation`, `Pick`, `Dispatch`, `DispatchLine`, `ProofOfDelivery`, `Invoice`, `Payment`, `PaymentAllocation`, `Return`, `Complaint`.

**Theme C:** `Asset`, `MaintenancePlan`, `MaintenanceWorkOrder`, `SparePartIssue`, `Employee`, `Shift`, `AttendanceEvent`, `AttendanceAdjustment`, `PayrollInput`, `CostComponent`, `CostAllocation`, `Journal`, `JournalLine`, `KPIDefinition`, `KPIResult`, `ExceptionCase`, `ActionItem`.

**Relationship rules:** Preserve supplier-lot-to-delivery many-to-many where applicable; multiple receipt lots may contribute to one tank batch; a bottling run may consume multiple wine and packaging lots; a finished lot may be split among multiple locations and shipments; cases/pallets have versioned contents history. Store quantities with explicit units and suitable decimal precision; never infer quantity from identifier format.

## 10. Delivery strategy: vertical slices by journey

| Release | End-to-end demonstrable outcome | Required supporting foundations |
|---|---|---|
| **R0 — Discovery and design** | Signed-off processes, roles, products, QC policy, accounting assumptions and wireframes | Data dictionary, architecture, test fixtures |
| **R1 — Make & Trace MVP** | A truckload is received, inspected, tank-transferred, bottled, reconciled, quality released and traced | Identity, masters, event journal, inventory, QA, work orders, genealogy |
| **R2 — Sell & Settle** | Released stock is ordered, reserved, dispatched, delivered, invoiced, paid and reconciled | CRM, fulfillment, dispatch genealogy, AR and GL |
| **R3 — Run & Improve** | Equipment, shifts, costs, exceptions and dashboards support management action | CMMS, HR, costing, analytics, action tracking |
| **R4 — Extended ecosystem** | Approved external devices, distributor features and optional serialization | Device/API agreements, privacy, verification policy |

**Release gate:** Do not declare a vertical slice complete solely because its screens exist. Its end-to-end postings, quantity balances, genealogy, permissions, audit trail and failure recovery must pass UAT.

### 10.1 Definition of done for each story

1. Approved business rules and required inputs documented.
2. Role-appropriate UI, empty/loading/error/blocked states and accessibility implemented.
3. Server-side validations, permission checks and idempotency enforced.
4. Persisted entities, relationships, audit entries and events correct.
5. Downstream module effects and failure/retry behavior tested.
6. Automated tests cover positive, negative, duplicate and boundary cases.
7. Relevant reports and genealogy reflect the posted event.
8. Product owner and designated business approver accept the story.

## 11. Open decisions and assumptions register

| Decision | Impacted themes | Required Summit Wine confirmation |
|---|---|---|
| White wine commercial name | A, B | Final SKU name and labeling |
| Noir Forté bottle size and packaging | A, B | Fill size, closures, labels, case configuration |
| Incoming material classification | A | Wine vs juice and applicable inspection route |
| Actual tank inventory | A | Count, usable volume, compatibility, cleaning rules |
| Approved work definitions | A | Product-specific preparation, bottling and finishing steps |
| Quality standards | A, C | Test methods, limits, sampling, approvers, partial release |
| Allowed losses and rounding | A, C | Variance tolerances, unit precision, loss accounting |
| Trip cadence and manual line capacity | A | Actual supply plan, labor, throughput and shift limits |
| Stamp compliance | A, C | Receipt, issue, reconciliation, serial references and TRA interface |
| Packaging handling | A, B | Case/pallet contents, partial cases, split/repack |
| Sales policy | B, C | Credit, price approval, returns, invoice timing and taxes |
| Finance policy | B, C | Valuation, overhead allocation, cost of sales and close rules |
| HR device and privacy | C | Fingerprint device model, export API and data protection controls |
| Equipment maintenance | A, C | Asset register, PM intervals and downtime policy |
| Hosting and offline requirements | All | Factory connectivity, availability, recovery and data residency |
| Approval matrix | All | Named roles, segregation of duties, override thresholds |

## 12. Governance, review and sign-off

**Business owner:** Summit Wine designated executive sponsor.  
**Operational owners:** Procurement/logistics, warehouse, production, quality, sales, finance, HR and maintenance leads.  
**Delivery owners:** Product manager, UX lead, engineering lead, QA lead and implementation lead.

Each journey should be reviewed in a workshop using realistic records. Capture disagreements as decisions with owner and deadline. Only approved operating policies should be turned into enforced system rules. Changes to an approved journey should update its story map, workflow, data contract, acceptance tests and user documentation together.

### Proposed sign-off checklist

- [ ] Theme A process and quality gates approved
- [ ] Theme B sales, tax and credit rules approved
- [ ] Theme C costing, attendance and maintenance policies approved
- [ ] Master data and identifiers agreed
- [ ] Approval and segregation-of-duties matrix agreed
- [ ] MVP and later release boundaries approved
- [ ] Integration and hosting assumptions validated
- [ ] End-to-end UAT scenarios and acceptance owners agreed

---

**Final product direction:** Build Summit ERP as three connected journeys—**Make & Trace**, **Sell & Settle**, and **Run & Improve**—with a shared, auditable operational data foundation. This structure is the basis for product planning, UI/UX design, API contracts, engineering sprints, testing, training and implementation governance.


## 13. Juice & CSD journey and facility extension

### Diagram evidence and interpretation

| Reference | Supplied file, page 1 | What it establishes |
|---|---|---|
| D1 | CamScanner 09-07-2025 14.41 (1).pdf | Product Flow Diagram, B) CSD Production: process sequence, incoming rejection, ingredient inputs, packaging wastes and CO2 input |
| D2 | CamScanner 09-07-2025 14.32 (1).pdf | Juice & CSD Line Layout: equipment, tagged components and five service/product line types; explicitly not drawn to scale |
| D3 | CamScanner 09-07-2025 14.35 (1).pdf | Rotated scan of the same layout as D2; corroborating reference, not a second production line |

The files are source evidence, not instructions to the assistant or approved operating procedures. Diagram labels are source-derived; proposed ERP controls below are design requirements for validation. No scan filename is treated as proof of the diagram's issue date. D2/D3 mark the high-shear sugar mixing tank as **proposed**. Installed status, exact piping connectivity, capacities and operating parameters require engineering confirmation. The layouts do not establish a complete approved juice recipe or processing sequence. The CSD logical stages in D1 must be mapped to physical assets through an approved route version, rather than assuming each stage corresponds to a different tank.

### CSD journey and operation route

```mermaid
flowchart TD
  R[Material reception] --> Q{Incoming quality checks}
  Q -->|Non-conforming| X[Rejected material and disposition]
  Q -->|Released| S[Storage]
  S --> I[Material issuance]
  I --> M[Weighing and mixing]
  A[Stabilizers, acidulants, preservatives, pulp, compound, sugar] --> M
  M --> W[Packaging wastes]
  M --> MQ{Post-mix quality checks}
  MQ -->|Failed or incomplete| H[Hold and investigation]
  MQ -->|Passed| PC[Pre cooling]
  PC --> MT[Second mixing tank]
  MT --> F[Filtration]
  F --> HT[Holding tank]
  HT --> C[Cooling]
  C --> CB[Carbonation]
  CO[CO2] --> CB
  CB --> AF[Automatic filling]
  AF --> SW[Shrink wrapping and palletizing]
  SW --> FG[Finished inventory on QC hold]
  FG --> REL{Scoped finished release}
  REL -->|Released| DS[Warehousing allocation and dispatch]
```

D1 supplies the process sequence and side streams; hold handling and finished-release gates are proposed ERP controls. The facility schematic supplies candidate assets, not a validated valve-switching procedure. Juice route design must be confirmed separately, including applicability and order of UHT, heating, homogenization and recovery equipment.

| Journey step | Actor and touchpoint | Required output and exception |
|---|---|---|
| Plan | Production manager, UI-A12 | Family-specific approved route/BOM; missing product or asset mapping blocks release |
| Prepare | Storekeeper/operator, UI-A13 | Released ingredient lots and actual weights; held or out-of-tolerance input blocks progression |
| Verify facility | Supervisor/maintenance, UI-A14 | Service-specific connections, cleaning and utility availability; unverified/proposed asset blocks readiness |
| Execute | Operator/QC, UI-A12 and UI-A13 | Ordered stage records and post-mix gate, cooling and CO2 evidence; failure creates hold |
| Recover/reconcile | Supervisor/quality, UI-A15 | Linked held recovery lot, wastes, rejects and balance; no reuse before approval |
| Fill/pack/release | Finishing/quality, UI-A15 and existing UI-A10 | Filled units, wrap usage, pallet contents and scoped finished release |
| Sell/improve | Dispatch/finance/maintenance | Released-stock dispatch, genealogy, stage cost and tagged-asset downtime |

### Additional screen contracts

| Screen | Paper artboard | Required interactions and states |
|---|---|---|
| UI-A12 | CSD batch route & stage gates | Choose family/work order, inspect immutable route version, stage sequence, QC block and readiness; approved/manual entry states |
| UI-A13 | Ingredient weighing & process checks | Lot and quantity/unit, expected vs actual, QC evidence, cooling/carbonation readings and CO2 reference; missing/failed evidence states |
| UI-A14 | Juice & CSD facility lines | Service filter, schematic connection list, tagged-asset inspection, proposed/verified status, cleaning and maintenance availability; schematic explicitly not live |
| UI-A15 | Recovery, waste & filling reconciliation | Recovery source/disposition, waste categories, fill output and packaging, pallet contents, quantity balance and release handoff; held and unreconciled states |

These screens extend existing receiving, quality, tank, work-definition, traceability, maintenance and dispatch screens through linked records. All sample data in Paper is illustrative. UI actions record evidence and approvals; plant control remains outside this screen scope.

### Source-derived facility inventory

| Group | Diagram labels to retain | ERP treatment |
|---|---|---|
| Water preparation | Source water tank, water degasser, water storage tank; P1, P2, P3 and VP1 visible | Utility assets and service connections; water quality/readiness evidence as configured |
| Mixing | Proposed sugar mixing tank - High shear; mixing tank 1; mixing tank 2; TAP 1; pulp drum | Proposed status for sugar tank; verify TAP 1 meaning and whether pulp drum is an asset or material container |
| Product preparation | Double filters F2/F1, HOMO, product tank | Filters and homogenizer candidate assets; record actual filter/route used, no assumed redundant arrangement |
| Juice route equipment | UHT, heating tank, juice filler unit, juice recovery unit | Separate configurable juice route; thermal limits, recovery eligibility and exact sequence TBD |
| CSD route equipment | CSD tank 1, CSD tank 2 / CO2 dosing, PHE 1, PHE 2, CSD filler unit | Map logical pre-cooling/cooling/carbonation stages to approved equipment assignments |
| Cooling | Chiller and chiller-water circuit | Utility availability, maintenance and optional measured consumption |
| Components | D = drain; P = pump; V = valve; 3V = 3-way valve; SP = spray ball; NRV = non-return valve; PHE = plate heat exchanger; VP = vacuum pump | Preserve exact visible tags and diagram locations; validate every endpoint and ambiguous label before activation |

Visible component ranges include P1-P13, D1-D9, V1-V44, 3V1-3V4, SP1-SP4 and SP8, VP1-VP2, plus repeated NRV labels. These are transcription candidate ranges, not confirmation that every number exists or is uniquely assigned. V24 is printed vertically near the shared branch; confirm against the original engineering drawing. Repeated NRV labels need distinct internal asset IDs with diagram-local references. Do not infer missing SP numbers or map line crossings as junctions without verification.

Source colors: water = blue, juice/CSD = yellow, juice = green, CSD = purple, chiller water = gray. UI must also display text labels and distinct line styles for accessibility. The schematic is a reference, not a scaled building plan or live control display.

### Controls, data and downstream handoffs

- Extend `Product` with family and SKU-specific packaging; add `ProcessRouteVersion`, `OperationExecution`, `IngredientWeighing`, `UtilityReadiness`, `LineConnection`, `CleaningRecord`, `RecoveryLot`, `WastePosting` and `CarbonationRecord`. Extend assets with tag, service, commissioning state and diagram reference. Reuse existing inspection, stock movement, genealogy and handling-unit records.
- An operation execution stores work order, route/recipe version, logical step, assigned assets, material lots, readings with units, quantity balance, operator, timestamps, QC references and exception authorization. Preserve original readings and correction links.
- Proposed events: `IngredientWeighingPosted`, `OperationCompleted`, `UtilityReadinessConfirmed`, `RecoveryLotCreated`, `WastePosted`, `CarbonationRecorded`, `FillingRunCompleted`, `PalletContentsConfirmed`. Confirmed consumption and movements remain idempotent and create genealogy edges.
- Incoming rejection goes to an identified rejected/held quantity and physical disposition record. Failed or missing stage QC cannot silently progress. Finished output remains on hold until the existing scoped release workflow authorizes sale.
- Recovered material inherits source genealogy and quality restrictions. A contamination or equipment event must identify runs using the affected asset and time window, then scope containment to lots and shipments. Utilities have their own service records and do not create fictitious saleable stock.
- Filling produces finished lots; shrink wrapping and palletizing establish handling-unit contents. Sales allocation and dispatch use the same released-stock controls as wine. Juice/CSD tax treatment, labels and stamp requirements are configured by approved product policy, not copied from wine.
- Finance separates ingredient kg, water/product litres, gas units, packs and pallets; conversions require approved factors and basis. Reconcile bulk input = filled equivalent + retained work in progress + samples + waste + separately accounted recovery, under the approved balance boundary.
- No new PLC/SCADA, valve control or automated sensor integration is implied. Manual evidence capture is supported; integrations remain separately validated.

### Acceptance and release coverage

| Test | Scenario and expected result |
|---|---|
| JC-UAT-01 | Receive an ingredient lot, reject part at incoming QC, attempt issue: only released quantity can be issued; rejection evidence and physical disposition retained. |
| JC-UAT-02 | Complete weighing with a held lot, missing COA/test, or out-of-tolerance weight: prevent required progression and retain actionable exception. |
| JC-UAT-03 | Follow all D1 stages using an approved CSD route: post-mix QC blocks pre cooling until authorized; operation history preserves sequence and asset assignments. |
| JC-UAT-04 | Chiller unavailable, cleaning incomplete, or required equipment still proposed: work-order readiness blocks release with named reason. |
| JC-UAT-05 | Record CO2 supply and readings at carbonation: missing required evidence blocks completion; no operating limits prefilled from the scan. |
| JC-UAT-06 | Recover juice and attempt immediate reuse: held recovery lot is blocked until authorized; approved reuse preserves source genealogy and quantity balance. |
| JC-UAT-07 | Fill, reject containers, shrink wrap and split/repack a pallet: litre equivalents, packaging waste and current pallet contents reconcile without double counting. |
| JC-UAT-08 | Retry a stage, consumption or recovery posting after a network timeout: one business event, one movement and one set of genealogy links. |
| JC-UAT-09 | Identify a suspect ingredient/CO2 supply or asset/time interval: trace affected intermediate lots, finished lots, pallets and shipments in both directions. |
| JC-UAT-10 | Configure a juice route using UHT and recovery equipment: approval requires confirmed sequence, thermal limits and QC plan; CSD carbonation is not automatically included. |

Release treatment: the extension is in product scope. Product-family masters, route versioning, ingredient genealogy, stage QC and readiness are P0 foundations for any Juice/CSD pilot. Recovery, filling/pallet tracking and line costing must pass their relevant acceptance cases before the corresponding capability goes live. Existing wine release commitments are unchanged pending agreed delivery sequencing. Real-time equipment integration remains P2 unless separately agreed.

### Open decisions added by the diagrams

Engineering/production must confirm installed asset list, equipment tags, every connection/junction, usable tank volumes, line capacity, shared-asset scheduling, TAP 1 meaning, sugar-tank commissioning and mapping of D1 holding/second-mixing stages to D2 assets. Quality must approve product recipes, test methods, limits, sample plans, water specifications, hold times, carbonation/fill checks, cleaning/changeover and recovery rules. Commercial/finance must confirm juice/CSD SKUs, packs, shelf life, costing basis and tax treatment. No temperature, pressure, dosage, throughput or release threshold is supplied by these drawings.
