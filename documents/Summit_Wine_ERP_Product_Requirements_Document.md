# SUMMIT WINE ERP
## Product Requirements Document (PRD)

| Document control | Value |
|---|---|
| Product | Summit ERP — Integrated Manufacturing and Enterprise Management |
| Version | 1.1 |
| Date | 26 October 2026 |
| Status | **Proposed — subject to Summit Wine validation and approval** |
| Audience | Summit Wine management, product owner, engineering, UX/UI, QA, implementation and compliance teams |
| Source baseline | *Journey-Led Product Specification v2.1*; *Summit Wine ERP — User Stories v1.1*; Summit Wine operational concept and work-order presentations; supplied CSD flow and Juice & CSD layouts (D1-D3) |

> **Interpretation:** **Confirmed in source material** means explicitly described in Summit Wine's supplied draft presentations, not independently verified as operational fact. **Proposed** means a product design recommendation. **TBD** means a client decision is required. Illustrative quantities and identifiers must never be used as live production standards without approval.

## 1. Product overview

### 1.1 Problem statement

Summit Wine needs a coherent operational record across wine, juice and CSD manufacturing, inbound material deliveries, inventory and tanks, quality inspections, approved manufacturing work, bottling and packaging, distribution, commercial transactions, finance, workforce and equipment. Disconnected records would undermine stock accuracy, authorization, costing, genealogy and management reporting.

### 1.2 Product vision

**One auditable operational system that connects every material, product, transaction and decision—from supplier dispatch to customer delivery and management insight.**

### 1.3 Journey-led product strategy

The product is organized around three themes:

| Theme | End-to-end journey | Outcome |
|---|---|---|
| **A — Make & Trace** | Supplier dispatch → receipt → incoming QC → tank storage → approved work order → bottling/packaging → reconciliation → finished QC → finished inventory | Controlled production with verifiable material-to-product genealogy |
| **B — Sell & Settle** | Released inventory → sales order → reservation → pick/dispatch → proof of delivery → invoice → payment → reporting | Reliable order fulfillment and financial accountability |
| **C — Run & Improve** | Operational events → costs, quality, maintenance, workforce and sales evidence → exceptions and dashboards → decisions | Enterprise control and continuous improvement |

These themes are **functional value streams**, not isolated software silos. Each must reuse the same product, location, lot, transaction, identity and audit records.

### 1.4 Product goals and success metrics

| Goal | Suggested measurement | Target |
|---|---|---|
| Reliable material accounting | Reconciled receipts, transfers and production issues / total eligible transactions | Agree baseline and target in discovery |
| Traceability | Ability to traverse supplier lot → finished lot → recorded customer shipment and reverse | Demonstrated in UAT |
| Controlled quality | Zero unauthorized issues or sales allocations from held/rejected stock | Mandatory acceptance condition |
| Accurate production execution | Work orders with complete inputs, outputs, loss and approvals | Agree operating target |
| Commercial visibility | Order, shipment, invoice and payment linkage | Demonstrated in UAT |
| Management insight | Dashboard metrics reconcile to posted source transactions | Mandatory acceptance condition |
| Usability | Role-based task completion without unnecessary duplicate entry | Measured during pilot |

No percentage improvements or financial returns are promised without baseline data.

## 2. Operational context and boundaries

### 2.1 Source-derived planning context

- Supplier named in the source: **Dodoma Wine**; proposed destination: **Summit Wine facility, Moshi**.
- Inbound planning illustration: approximately **20 trucks of 1,000 litres each**. This does **not** establish daily production capacity, storage capacity or a delivery commitment.
- Tank planning illustration: **3,000 litres per brand tank**; actual tank count, usable capacity, configuration and compatibility remain TBD.
- Products: **Summit Reserve Wine – Red Blend**, a **white wine (final name TBD)** and **Summit Noir Forté**.
- Red and white wine: **750 ml bottles**; Noir Forté fill size TBD.
- Standard case: **12 bottles**; pallet and partial-case rules TBD.
- Manual labeling and TRA tax stamp application are described for red and white wine; Noir Forté finishing route TBD.
- The initial facility **does not perform fermentation**.
- The work-order and genealogy presentations contain **illustrative process examples**, not approved recipes, statutory interpretations, yield norms or accounting policies.

### 2.2 In scope

Core master data; supplier and purchasing records; inbound trips and receipts; inventory and tank movements; wine, juice and CSD product families; operation-specific QC gates; versioned work definitions; production planning, authorization and execution; packaging and stamp reconciliation; lot genealogy; warehouse and dispatch; CRM, sales, invoicing and collections; costing and accounting; workforce and attendance; maintenance; reporting; security and audit.

Juice/CSD scope includes ingredient weighing/mixing, cooling, filtration, carbonation, automatic filling, shrink wrapping, palletizing, facility service networks, utilities and controlled recovery. See the diagram extension below for requirements and evidence boundaries.

### 2.3 Out of scope unless separately approved

- Fermentation or vineyard/agricultural production management.
- Assumed direct integration with TRA/TBS platforms where interfaces, approvals or requirements are unconfirmed.
- Guaranteed individual-bottle or consumer identification without a reliable serialized identifier and verified downstream scan events.
- Real-time vehicle GPS, automated tank sensors or equipment telemetry without compatible devices.
- E-commerce, distributor portal, AI forecasting or consumer loyalty features.
- Automatic statutory compliance certification; the ERP can record evidence but cannot replace required legal/regulatory review.

## 3. Users, responsibilities and permissions

| Role | Core jobs | Sensitive actions |
|---|---|---|
| General Manager | Cross-business review and exception oversight | Policy approvals as configured |
| Procurement Officer / Manager | Suppliers, requisitions, purchase orders | PO approval, supplier changes |
| Logistics Coordinator / Driver | Trips, dispatch and arrival evidence | Confirm trip status |
| Receiving Clerk / Storekeeper | Receive, locate, issue and count stock | Confirm physical movement |
| Warehouse Manager | Storage control and stock reconciliation | Approve adjustments |
| Production Manager | Define routes, plan, release work | Approve versioned work definition and work-order execution |
| Production Supervisor / Operator | Perform assigned operations and record actuals | Confirm operation and consumption |
| Chemist / QC Officer | Inspect and document results | Recommend disposition |
| Quality Manager | QC decisions, holds and investigations | Authorize release and containment |
| Sales Representative / Manager | Customer, quote, order and price administration | Discount and order approvals |
| Accountant / Finance Manager | AP, AR, payments, costing and GL | Financial posting, adjustments, period closure |
| HR Officer / Shift Supervisor | Employee roster, attendance and exceptions | Approve attendance corrections |
| Maintenance Technician / Manager | Faults, planned service, parts | Return equipment to service |
| Administrator / Auditor | Configure access and inspect evidence | Privileged configuration; read-only audit access |

**Permission rule:** Authorization is evaluated server-side at transaction time; hiding a button is not an access-control mechanism. Approval rights must be configurable and, where feasible, separated from initiation rights.

## 4. Cross-cutting product rules

| ID | Requirement | Priority | Verification |
|---|---|---|---|
| CORE-001 | Every posted business transaction has a stable unique ID, actor, timestamp, status and relevant source reference. | P0 | Inspect receipt, transfer, work order, QC and dispatch records |
| CORE-002 | Drafts are editable; posted records are immutable except through explicit authorized reversal/correction. | P0 | Attempt edit after posting; inspect reversal chain |
| CORE-003 | Duplicate submissions cannot create duplicate postings (idempotent command handling). | P0 | Retry same submission repeatedly |
| CORE-004 | Physical quantity, quality eligibility, reservations and financial valuation are represented separately. | P0 | Hold stock and verify physical balance remains while availability changes |
| CORE-005 | No negative available inventory unless an explicit approved business policy allows it. | P0 | Attempt over-issue and over-reservation |
| CORE-006 | Every confirmed lot transformation preserves parent-child source relationships. | P0 | Trace mixed incoming lots into finished lots |
| CORE-007 | Approval binds to the exact record version, approver identity, decision time and evidence. | P0 | Change record after approval; require reapproval |
| CORE-008 | Units and conversions are explicit: litres, millilitres, bottles, cases, labels, stamps and currency. | P0 | Validate quantity arithmetic and rounding |
| CORE-009 | The system distinguishes event occurrence time from server posting time; offline drafts are not posted stock movements. | P0 | Create offline draft and inspect balances |
| CORE-010 | Operational exceptions are visible, attributable, assigned and resolvable without silently discarding evidence. | P0 | Trigger discrepancy and close with documented decision |
| CORE-011 | Audit trails and access to sensitive data follow retention and least-privilege policies approved by Summit Wine. | P0 | Permission and audit tests |
| CORE-012 | Every dashboard KPI links back to authoritative posted source records. | P1 | Drill into sample KPI and reconcile total |

## 5. Theme A — Make & Trace

### 5.1 Business outcome

Move identifiable supplier wine into approved finished stock through controlled receiving, quality decisions, tank transfers, production work, packaging reconciliation and auditable genealogy.

### 5.2 Capability requirements

| ID | Capability and behavior | Priority | Acceptance / guardrail |
|---|---|---|---|
| A-FR-001 | Maintain versioned product/SKU masters with product-specific bottle size, labels, closures, case rules and effective dates. | P0 | Work order references an approved immutable version |
| A-FR-002 | Maintain supplier, vehicle, driver, trip, dispatch and delivery references. | P0 | One receipt can be linked to a source dispatch and supplier lot |
| A-FR-003 | Capture dispatched, measured received and accepted volumes separately. | P0 | Discrepancy is calculated; resolution recorded |
| A-FR-004 | Create unique incoming lots and default to appropriate receiving/QC status. | P0 | No automatic production availability before authorized QC |
| A-FR-005 | Support receiving, pre-bottling and finished-product inspection plans and scoped decisions. | P0 | Held/rejected quantities cannot enter ineligible next step |
| A-FR-006 | Maintain tank master, usable capacity, cleaning state, compatibility and contents by contributing source lot. | P0 | Block overcapacity and invalid transfer |
| A-FR-007 | Support approved versioned work definitions, BOM, route, operations and required approvals. | P0 | Release blocked if no valid approved definition |
| A-FR-008 | Scale variable material quantities by target batch size while retaining fixed activities such as cleaning and QC. | P0 | Example scaling does not incorrectly halve fixed requirements |
| A-FR-009 | Create, approve, release, execute, reconcile and close production work orders. | P0 | Execution authorization distinct from finished QC release |
| A-FR-010 | Capture actual wine input, bottle fill, samples, loss, packaging issued/used/damaged/returned and output. | P0 | Quantities reconcile or generate exception |
| A-FR-011 | Reconcile TRA stamps issued, applied, damaged and returned; distinguish stamp application from individual serial capture. | P0 | Stamp balances reconcile without falsely asserting serialized scan proof |
| A-FR-012 | Create finished lots, cases/pallets where used, and quality-held stock pending release. | P0 | Saleable quantity excludes held stock |
| A-FR-013 | Preserve genealogy from supplier lot and delivery through tank, work order, finished lot and subsequent movement. | P0 | Forward/backward trace produces transaction-backed path |
| A-FR-014 | Search by supplier lot, incoming lot, tank batch, work order, finished lot and available serial/stamp references. | P0 | Unknown identifiers return no match, not guessed relationships |
| A-FR-015 | Support quality incident containment, affected-lot lookup and controlled disposition. | P1 | Related stock can be held without erasing transaction history |

### 5.3 Operational states

- **Incoming lot:** Draft receipt → Received/on hold → Inspected → Released / Rejected / Continued hold.
- **Tank transfer:** Draft → Validated → Authorized → Posted; invalid transactions remain unposted.
- **Work definition:** Draft → Review → Approved/effective → Superseded/retired.
- **Work order:** Draft → Validated → Approved → Released → In progress → Completed → Reconciled → Closed; cancellation and exception states require rules.
- **Finished lot:** Created/on hold → Inspected → Fully released / Partially released / Rejected / Continued hold.

### 5.4 Quantity integrity examples (illustrative, not approved standards)

**Wine balance:** 3,000 L input = 2,970 L filled (3,960 × 0.75 L) + 15 L samples + 15 L recorded loss.

**Finished QC:** 3,960 bottles produced = 3,924 released + 36 held.

**Bottles:** 4,040 issued = 3,960 filled + 20 damaged + 60 returned.

**TRA stamps:** 4,000 issued = 3,960 applied + 10 damaged + 30 returned.

These examples are **test fixtures**, not target yields or permissible loss limits.

### 5.5 Primary UX surfaces

Inbound delivery queue; receiving/reconciliation; lot details; QC queue and inspection; tank overview and transfer; product/BOM/work-definition editor; production plan; work-order execution; bottling and packaging capture; reconciliation review; genealogy explorer; hold/release actions.

## 6. Theme B — Sell & Settle

### 6.1 Business outcome

Convert authorized, available finished inventory into fulfilled orders and reconciled commercial and financial records.

### 6.2 Capability requirements

| ID | Capability and behavior | Priority | Acceptance / guardrail |
|---|---|---|---|
| B-FR-001 | Maintain customer/distributor profiles, contacts, terms, authorized prices and activity history. | P1 | Customer changes are permission-controlled |
| B-FR-002 | Create quotations and sales orders with lines, quantities, prices, taxes/discounts and approval status. | P1 | Totals are server-calculated; discount limits enforced |
| B-FR-003 | Calculate available-to-promise from **released stock minus existing reservations**, subject to allocation policy. | P1 | Held stock cannot be allocated |
| B-FR-004 | Support order reservation, partial fulfillment, backorder and cancellation rules. | P1 | Reservations are released on approved cancellation |
| B-FR-005 | Create pick lists tied to eligible finished lots/cases/pallets. | P1 | Picked items match approved reservation and location |
| B-FR-006 | Record dispatch, transporter, shipment contents, destination and proof-of-delivery evidence. | P1 | Shipment-to-customer genealogy preserved |
| B-FR-007 | Create customer invoices with approved tax and posting logic; support credit notes/returns. | P1 | No duplicate invoice posting |
| B-FR-008 | Record receipts, allocations, outstanding balances and reconciliation. | P1 | Partial payments leave correct open balance |
| B-FR-009 | Support complaints and returns linked to original customer, shipment and product lot. | P1 | Return stock defaults to appropriate inspection/hold |
| B-FR-010 | Generate order, revenue, receivables and fulfillment reports from posted events. | P1 | Reports reconcile to orders, dispatches and ledger |

### 6.3 Commercial state rules

- **Sales order:** Draft → Submitted → Approved → Reserved / Backordered → Picked → Dispatched → Delivered → Closed; cancellation requires explicit release of commitments.
- **Shipment:** Draft → Picked → Verified → Dispatched → Delivered / Delivery exception.
- **Invoice:** Draft → Approved/posted → Partially paid → Paid / Credited / Written off by authorization.
- **Returned stock:** Received → Quality hold → Inspected → Approved disposition.

**Traceability boundary:** Shipment to a distributor proves a recorded distributor/customer destination, **not** the identity of the ultimate consumer. Consumer-level traceability requires an additional verified scan, registration or downstream event.

### 6.4 Primary UX surfaces

Customer directory; account view; quotation/order editor; stock availability; allocation; picking; dispatch; delivery evidence; invoices; receipts; credit notes; sales and AR dashboards.

## 7. Theme C — Run & Improve

### 7.1 Business outcome

Turn posted operational evidence into trustworthy costing, workforce coordination, equipment availability, quality improvement and management decisions.

### 7.2 Capability requirements

| ID | Capability and behavior | Priority | Acceptance / guardrail |
|---|---|---|---|
| C-FR-001 | Maintain chart of accounts, fiscal periods, AP, AR, journals and approved posting mappings. | P1 | Subledger totals reconcile to GL |
| C-FR-002 | Allocate material, labor and overhead to work orders using finance-approved cost policies. | P1 | Actual unit cost and variance reproducible |
| C-FR-003 | Track budgets, expenses and approvals with supporting documents. | P1 | No unauthorized expense approval |
| C-FR-004 | Maintain employee, department, position, shift and roster records. | P1 | Valid shift assignments; history retained |
| C-FR-005 | Import compatible fingerprint/biometric attendance **events**; reconcile against shifts and exceptions. | P1 | No assumed device compatibility; duplicate events handled |
| C-FR-006 | Approve attendance corrections and prepare payroll inputs under agreed policy. | P1 | Correction has actor, reason, original and approved value |
| C-FR-007 | Maintain equipment assets, operating status, preventive maintenance schedules and fault work orders. | P1 | Unavailable equipment is flagged to production planning |
| C-FR-008 | Record maintenance labor, spare parts, downtime, verification and return-to-service approval. | P1 | Asset status changes only after authorized verification |
| C-FR-009 | Maintain nonconformance, corrective/preventive action and incident ownership. | P1 | CAPA has owner, due date, evidence and closure decision |
| C-FR-010 | Provide role-specific operational dashboards, exception queues and drill-down reporting. | P1 | KPI source and update time are visible |
| C-FR-011 | Provide exportable audit, traceability, quality, inventory and finance evidence. | P1 | Exports respect authorization and filter scope |
| C-FR-012 | Configure master data, workflows, roles, thresholds and integrations through controlled administration. | P0/P1 | Configuration changes audited; no silent retroactive changes |

### 7.3 Costing design

Work-order cost categories: bulk wine, packaging, direct labor, approved overhead and other finance-approved cost components. Define planned, actual, variance, unit cost, WIP/finished-goods treatment and timing of financial recognition during discovery. **No costing method is assumed approved.**

### 7.4 Primary UX surfaces

Finance workbench; costing and variance; HR roster; attendance exceptions; payroll input; asset register; maintenance board; CAPA board; executive dashboard; approvals inbox; audit explorer; administration.

## 8. Information architecture and logical data model

### 8.1 Core entities

| Domain | Entities / key relationships |
|---|---|
| Identity | User, Role, Permission, Approval, AuditEvent |
| Master data | Product, SKU, UnitOfMeasure, BOMVersion, WorkDefinitionVersion, Supplier, Customer, Location |
| Procurement | Requisition, PurchaseOrder, PurchaseOrderLine, SupplierInvoice |
| Inbound | Vehicle, Driver, Trip, DispatchNotice, GoodsReceipt, ReceiptLine, IncomingLot |
| Inventory | InventoryLot, InventoryBalance, InventoryMovement, Reservation, StockCount, Adjustment |
| Tanks | Tank, TankStatus, TankCleaningRecord, TankTransfer, TankLotContribution |
| Quality | InspectionPlan, Sample, Inspection, TestResult, QualityDisposition, Hold, Nonconformance, CAPA |
| Manufacturing | ProductionPlan, WorkOrder, OperationExecution, MaterialIssue, MaterialReturn, BottlingRun, OutputLot, Reconciliation |
| Packaging | PackagingLot, StampIssue, StampApplication, StampReturn, Case, Pallet, ContainmentRelation |
| Genealogy | LotRelationship, TransformationEvent, TraceabilityEvidence |
| Commercial | Quote, SalesOrder, SalesOrderLine, Allocation, Pick, Shipment, ProofOfDelivery, Return, Complaint |
| Finance | Invoice, Payment, PaymentAllocation, CreditNote, Account, Journal, JournalLine, CostAllocation, FiscalPeriod |
| HR | Employee, Shift, Roster, AttendanceEvent, AttendanceAdjustment, Leave, PayrollInput |
| Maintenance | Asset, MaintenancePlan, MaintenanceWorkOrder, SparePartIssue, DowntimeEvent |

### 8.2 Essential relationship constraints

- Source lot → receipt line → tank contribution → work-order material issue → finished output lot.
- Finished lot → case/pallet → pick → shipment → customer.
- QC decision references the **specific lot, quantity, specification version and inspection evidence**.
- Production actuals reference a work order and authorized operation.
- A financial posting references its source document and cannot be silently duplicated.
- Corrections retain original and reversal references.
- Lot mixing preserves **all** contributing parent lots and amounts; do not overwrite parentage with a single supplier reference.

## 9. Integrations and technical interfaces

| Integration | Proposed direction | Dependency |
|---|---|---|
| Biometric attendance | Device/event feed → HR attendance | Exact device model, SDK/API and security review |
| Barcode/QR scanners | Scan → inventory, genealogy, pick, dispatch | Label format and scanning hardware |
| Label printer | ERP-approved label data → print | Printer/driver and label template |
| TRA stamps / statutory systems | Reconciliation records; optional interface | Legal/technical validation and approved access |
| Banking/payment channels | Statement or transaction import → finance reconciliation | Bank/payment provider interface |
| Production equipment | Optional telemetry → execution/maintenance | Equipment compatibility |
| Email/SMS | Notifications and approvals | Provider, costs and data protection terms |

**API principles:** versioned endpoints; role checks; validation; idempotency keys for postings; pagination and filtering; correlation IDs; explicit error responses; event delivery retries and dead-letter handling where asynchronous.

## 10. Nonfunctional requirements

| ID | Category | Requirement / acceptance approach |
|---|---|---|
| NFR-001 | Availability | Define operating hours, uptime SLA and maintenance windows before contract sign-off. |
| NFR-002 | Performance | Define realistic concurrent users and transaction volumes; validate representative workflows under load. |
| NFR-003 | Data integrity | ACID transactions for authoritative postings; reconciliation and rollback on failure. |
| NFR-004 | Security | TLS in transit, encryption at rest where supported, secrets management, RBAC, session controls and privileged access logging. |
| NFR-005 | Privacy | Minimize personal data, limit access, set retention/deletion policies and review applicable Tanzanian obligations. |
| NFR-006 | Backup/DR | Define RPO/RTO, backup frequency, offsite copies and test restore procedures. |
| NFR-007 | Observability | Centralized logs, metrics, error monitoring, transaction correlation and alerting. |
| NFR-008 | Usability | Responsive task-oriented UI, accessible form labels, clear validation, keyboard-friendly data entry. |
| NFR-009 | Connectivity | Support safe draft capture under poor connectivity where required; no offline authoritative inventory posting. |
| NFR-010 | Maintainability | Modular code, documented APIs, migrations, automated tests and deployment pipeline. |
| NFR-011 | Auditability | Append-only or equivalently tamper-evident audit history for critical events; approved retention period. |
| NFR-012 | Scalability | Support additional products, tanks, facilities and users without reworking the core domain model. |

## 11. UX and design requirements

1. **Role-based landing pages:** Show today's tasks, blockers, approvals and critical KPIs.
2. **Single task queue:** Receipts, inspections, work-order approvals, picking, CAPA and maintenance appear by role.
3. **Contextual records:** Every lot, work order and shipment has a unified timeline and linked documents.
4. **Fast shop-floor capture:** Large touch targets, few required steps, scan support and explicit confirmation of posted actions.
5. **Clear status language:** Distinguish physically present, QC-held, released, reserved, saleable and dispatched quantities.
6. **Exception-first design:** Highlight discrepancies and actionable resolution, not just success states.
7. **Permission-aware UI:** Show only relevant actions, while server authorization remains authoritative.
8. **Export and evidence:** Provide printable and downloadable business records with controlled access.
9. **Effective-date clarity:** Users can see which work definition, BOM, pricing and QC specification applies.
10. **No false traceability:** A tax stamp applied or shipment recorded does not prove a consumer scan.

## 12. Release strategy

| Release | Objective | Must deliver |
|---|---|---|
| **R1 — Manufacturing foundation (P0)** | Operational control from receipt to QC-released finished stock | Identity/RBAC, master data, inbound, lots, tanks, inventory, QC gates, work definitions, work orders, execution, packaging/stamps, reconciliation, genealogy, basic dashboard |
| **R2 — Commercial and enterprise (P1)** | Extend traceability into customers and financial/enterprise operations | Sales, reservations, dispatch, POD, invoices, payments, finance/production costing, HR/attendance, maintenance, CAPA, richer reporting |
| **R3 — Automation and ecosystem (P2)** | Advanced integrations and optimization | Consumer verification, portals, telemetry, forecasting and advanced analytics, only when approved |

**Release gate:** A release is accepted by complete end-to-end journeys and reconciled posted records, not by number of screens completed.

## 13. UAT and release acceptance

| ID | End-to-end test | Required result |
|---|---|---|
| UAT-001 | Receive 1,000 L dispatched / 995 L measured | Record 5 L discrepancy; received lot remains on appropriate hold |
| UAT-002 | Transfer more wine than tank usable free capacity | Transfer blocked, balances unchanged |
| UAT-003 | Attempt to issue held wine to production | Server denies issue |
| UAT-004 | Create work order without approved work-definition version | Release blocked |
| UAT-005 | Scale 3,000 L reference plan to 1,500 L | Variable materials scale; fixed QC/cleaning activities do not automatically halve |
| UAT-006 | Post 3,000 L bottling example | 2,970 L filled + 15 L samples + 15 L loss reconciles |
| UAT-007 | Reconcile bottles and stamps | Issued = used + damaged + returned, or documented exception |
| UAT-008 | Release 3,924 of 3,960 finished bottles | 36 remain held and cannot be allocated |
| UAT-009 | Combine three receipt lots in one tank | All three supplier lineages remain traceable |
| UAT-010 | Search forward from supplier lot | Related tank, work order, finished lots and shipments returned |
| UAT-011 | Dispatch to distributor | Distributor destination recorded; no invented final-consumer identity |
| UAT-012 | Retry a posted stock transaction | Exactly one authoritative posting |
| UAT-013 | Attempt unauthorized approval | Action denied and auditable |
| UAT-014 | Reverse a posted transaction | Original and correction remain linked; balances reconcile |
| UAT-015 | Invoice and partially pay customer order | Correct outstanding AR balance |
| UAT-016 | Mark equipment unavailable | Production planning flags affected availability |
| UAT-017 | Correct attendance event | Original event and approved adjustment preserved |
| UAT-018 | Drill down dashboard total | Underlying transactions reproduce displayed value |

### 13.1 Definition of done

A feature is complete only after its UI, backend validation, permissions, audit, data relationships, exception states, relevant automated tests, and business-owner UAT are complete. Posting and reconciliation requirements cannot be deferred as cosmetic enhancements.

## 14. Dependencies, assumptions and unresolved decisions

| Decision | Owner | Impact |
|---|---|---|
| White wine final name/SKU | Summit Wine | Product master and packaging |
| Noir Forté bottle size and route | Summit Wine | BOM, filling, label and stamp planning |
| Incoming wine vs juice classification | Summit Wine / compliance | Receipt, QC and regulatory records |
| Actual tanks, capacity and compatibility | Production/engineering | Transfer validations and planning |
| Approved process routes and operation sequence | Production/Quality | Work definitions and shop-floor UI |
| QC tests, limits, sample policy and approvers | Quality | Inspection forms and release logic |
| Tolerances for losses, yield and quantity variance | Production/Finance/Quality | Exception and reconciliation rules |
| TRA stamp tracking granularity and obligations | Compliance/Operations | Stamp inventory and serialization |
| Partial cases, pallets and label specifications | Warehouse/Production | Packaging and distribution |
| Financial costing and valuation methods | Finance | Manufacturing cost and GL |
| Approval matrix and separation of duties | Management | RBAC and authorization |
| Device models and factory connectivity | IT/Operations | Attendance, scanning, offline capture |
| Tax, invoice, accounting and retention requirements | Finance/Legal | Statutory integration and reports |
| Hosting, data ownership, backup targets and support | Management/IT | Architecture and commercial scope |

## 15. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Draft illustrations mistaken for approved operating rules | Formal signed master-data/specification validation before configuration |
| Traceability breaks from manual adjustments | Confirmed source-linked transactions; audited reversals |
| Quality-held stock sold or consumed | Server-side availability rules and UAT blocking tests |
| Device or statutory integration unavailable | Modular adapters; documented manual controls; no fabricated integration |
| Production downtime due to connectivity | Defined offline draft behavior, resilient hosting and recovery procedures |
| Inaccurate manufacturing costs | Finance-approved policies and reconciliation before financial reporting |
| Scope growth delays core launch | Journey-based release slices and change control |
| Poor shop-floor adoption | Operator-led prototyping, task-oriented UI and pilot training |

## 16. Governance and sign-off

The Summit Wine product owner should approve the prioritized backlog and decisions register. Production, Quality, Warehouse, Finance and IT owners must sign off their respective operating rules. Development should maintain requirement-to-story-to-test traceability. Scope changes after sign-off require impact assessment and approval.

**Approval status:** Pending. This document defines a proposed product baseline; it does not replace approved SOPs, laboratory standards, financial policy or legal compliance guidance.

## Appendix A — Detailed user-story backlog

The following standalone stories are included for traceability to the previously prepared backlog. They remain proposed until Summit Wine validates their roles, priorities and acceptance criteria.


### Theme A — Make & Trace


Supplier dispatch, receiving, quality, tank storage, work orders, bottling, reconciliation and finished inventory.

#### Epic: Master data

##### A-001 · P0

**User story:** As an administrator, I want to configure each wine SKU and packaging specification so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** sKU, fill size, units and effective versions validated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Supplier

##### A-002 · P0

**User story:** As procurement, I want to record Dodoma Wine and approved purchase documents so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** supplier and purchase references linked.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Logistics

##### A-003 · P0

**User story:** As logistics, I want to schedule truck trips with planned load and ETA so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** capacity and trip identity stored.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Receiving

##### A-004 · P0

**User story:** As receiving, I want to reconcile dispatched vs measured litres so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** difference computed and evidenced.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

##### A-005 · P0

**User story:** As receiving, I want to post an incoming lot under QC hold so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** no available-for-production stock created.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Quality

##### A-006 · P0

**User story:** As a chemist, I want to record product-specific incoming test results so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** required fields, limits and version captured.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

##### A-007 · P0

**User story:** As a Quality Manager, I want to approve or hold a defined quantity so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** approved amount cannot exceed eligible scope.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Tank

##### A-008 · P0

**User story:** As a supervisor, I want to see tank physical volume and free usable capacity so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** tank balances reconciled with posted movements.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

##### A-009 · P0

**User story:** As an authorized operator, I want to transfer wine into an eligible tank so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** server checks capacity, compatibility and QC.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Genealogy

##### A-010 · P0

**User story:** As quality, I want to see all receipt lots contributing to a tank batch so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** mixing preserves source quantity links.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Production

##### A-011 · P0

**User story:** As a manager, I want to maintain versioned approved work definitions so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** work order retains exact effective version.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

##### A-012 · P0

**User story:** As a manager, I want to plan quantities and calculate variable materials so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** 750 ml and 12/case conversion correctly handled.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

##### A-013 · P0

**User story:** As a manager, I want to create, approve and release work orders so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** materials and readiness checked before release.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Execution

##### A-014 · P0

**User story:** As an operator, I want to record bottling run inputs and output so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** consumption references material and wine lots.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Finishing

##### A-015 · P0

**User story:** As a finishing operator, I want to record labels, stamps and cartons used so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** issued/used/damaged/returned reconciled.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Reconciliation

##### A-016 · P0

**User story:** As a supervisor, I want to reconcile litres, bottles and components so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** variances require disposition before closure.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Finished QC

##### A-017 · P0

**User story:** As quality, I want to release part of a finished lot so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** only released less reserved becomes available.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Genealogy

##### A-018 · P0

**User story:** As quality, I want to trace a finished lot backward and supplier lot forward so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** confirmed evidence links navigable.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Corrections

##### A-019 · P0

**User story:** As an approver, I want to reverse an incorrect posted movement so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** original record preserved; stock recalculated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Inventory

##### A-020 · P1

**User story:** As warehouse, I want to record case and pallet composition so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** aggregation supports split and repack events.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Quality

##### A-021 · P1

**User story:** As quality, I want to manage nonconformance and rework so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** holds and custody movements distinct.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Costing

##### A-022 · P1

**User story:** As finance, I want to analyze actual batch cost and yield variance so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** planned vs actual and output-adjusted variance distinct.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Traceability

##### A-023 · P1

**User story:** As quality, I want to open a recall investigation and containment task so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** affected quantities and locations listed.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Serialization

##### A-024 · P2

**User story:** As authorized staff, I want to link bottle IDs to lots and stamp records where approved so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** uniqueness and scan events validated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.


### Theme B — Sell & Settle

Finished inventory, customer orders, reservations, dispatch, delivery, invoicing and collection.

#### Epic: CRM

##### B-001 · P1

**User story:** As sales, I want to create and update a customer account with delivery details so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** unique customer, contact and terms validated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Pricing

##### B-002 · P1

**User story:** As sales, I want to quote from an effective price list so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** price version and currency stored.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Approvals

##### B-003 · P1

**User story:** As a manager, I want to approve exceptional discounts and credit terms so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** approval before order release.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Orders

##### B-004 · P1

**User story:** As sales, I want to create a sales order with SKUs and requested quantities so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** unique order, line totals, requested date.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Availability

##### B-005 · P1

**User story:** As sales, I want to see only sale-eligible available quantities so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** held and reserved stock excluded.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Reservations

##### B-006 · P1

**User story:** As fulfillment, I want to reserve released lots for an approved order so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** reservation atomic and lot-aware.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Picking

##### B-007 · P1

**User story:** As warehouse, I want to pick and confirm exact finished lots so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** pick cannot exceed reservation/eligibility.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Packaging

##### B-008 · P1

**User story:** As warehouse, I want to scan or record case/pallet contents so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** split/repack history preserved.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Dispatch

##### B-009 · P1

**User story:** As logistics, I want to confirm shipment to a named customer so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** dispatch event posts stock movement once.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Delivery

##### B-010 · P1

**User story:** As logistics, I want to capture accepted quantity and POD separately so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** short/damaged delivery becomes exception.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Invoicing

##### B-011 · P1

**User story:** As accounting, I want to create a compliant invoice at approved posting point so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** source order/dispatch link and tax logic.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: AR

##### B-012 · P1

**User story:** As finance, I want to allocate payments to open invoices so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** no over-allocation without explicit credit handling.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Returns

##### B-013 · P1

**User story:** As customer service, I want to link complaint/return to shipment and lot so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** returned stock quarantined pending disposition.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Reporting

##### B-014 · P1

**User story:** As sales management, I want to review sales, orders and fill rate so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** metric definitions and filters visible.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Credit

##### B-015 · P2

**User story:** As finance, I want to enforce customer credit holds so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** override controlled and audited.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Distributor

##### B-016 · P2

**User story:** As distributor, I want to view my authorized orders and deliveries so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** tenant/customer data isolation.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Consumer

##### B-017 · P2

**User story:** As consumer, I want to scan a product code for approved information so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** scan does not falsely assert verified final ownership.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.


### Theme C — Run & Improve

Maintenance, workforce, costing, compliance, dashboards and management action.

#### Epic: Assets

##### C-001 · P1

**User story:** As maintenance, I want to register equipment, location and status so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** unique asset and maintenance history.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Faults

##### C-002 · P1

**User story:** As an operator, I want to report equipment faults from a work order so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** fault linked to run, asset and downtime.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Maintenance

##### C-003 · P1

**User story:** As a manager, I want to schedule preventive maintenance so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** due tasks and accountable owner generated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Repairs

##### C-004 · P1

**User story:** As a technician, I want to record parts, labor and checks so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** spare stock and cost references updated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Availability

##### C-005 · P1

**User story:** As production, I want to see equipment blocked for maintenance so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** unavailable asset cannot be assigned without override.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Workforce

##### C-006 · P1

**User story:** As HR, I want to manage employees, departments and shift rosters so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** shift assignments and status auditable.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Attendance

##### C-007 · P1

**User story:** As HR, I want to import biometric device events and resolve exceptions so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** employee matching and duplicate protection.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Payroll

##### C-008 · P1

**User story:** As payroll, I want to receive approved hours and overtime so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** only approved time records exported.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Costing

##### C-009 · P1

**User story:** As finance, I want to calculate material and conversion cost by batch so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** cost components reconcile to approved policy.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

##### C-010 · P1

**User story:** As finance, I want to distinguish spend variance from output-adjusted variance so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** formulas and actual output visible.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Accounting

##### C-011 · P1

**User story:** As accounting, I want to reconcile stock valuation with posted journals so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** differences surfaced with source references.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Quality

##### C-012 · P1

**User story:** As quality, I want to investigate nonconformance and track CAPA so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** containment, owner, evidence and verification.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Dashboards

##### C-013 · P1

**User story:** As management, I want to view KPIs with source drill-down so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** each KPI has owner, definition and freshness.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Alerts

##### C-014 · P1

**User story:** As a manager, I want to receive critical exception notifications so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** alerts are deduplicated and actionable.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Decisions

##### C-015 · P1

**User story:** As management, I want to assign and track improvement actions so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** owner, due date, outcome and audit trail.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Compliance

##### C-016 · P1

**User story:** As authorized staff, I want to retain tax-stamp and certification evidence so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** evidence linked to relevant lot/run/period.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Forecasting

##### C-017 · P2

**User story:** As management, I want to model demand and capacity scenarios so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** assumptions explicitly labeled.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### Epic: Integration

##### C-018 · P2

**User story:** As IT, I want to connect supported attendance and equipment devices so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** device compatibility and error recovery tested.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.


## Backlog validation notes

- Confirm the final approval matrix, quality thresholds, tax-stamp handling, tank capacities, product specifications and accounting policies before implementation.
- A P0/P1/P2 designation is a proposed release priority, not a commitment of delivery dates.
- Acceptance criteria above are initial story-level checks; detailed test cases should be elaborated during sprint refinement.


## Juice & CSD extension from supplied product and facility diagrams

**Added:** 26 October 2026. This extension adds Juice and Carbonated Soft Drinks (CSD) alongside the existing wine operation. Earlier wine examples remain family-specific and do not limit the new product scope. Where earlier text describes three QC gates or manual finishing, it refers to the wine baseline; Juice/CSD use their approved operation-specific QC and filling/packing routes.

### Diagram evidence and interpretation

| Reference | Supplied file, page 1 | What it establishes |
|---|---|---|
| D1 | CamScanner 09-07-2025 14.41 (1).pdf | Product Flow Diagram, B) CSD Production: process sequence, incoming rejection, ingredient inputs, packaging wastes and CO2 input |
| D2 | CamScanner 09-07-2025 14.32 (1).pdf | Juice & CSD Line Layout: equipment, tagged components and five service/product line types; explicitly not drawn to scale |
| D3 | CamScanner 09-07-2025 14.35 (1).pdf | Rotated scan of the same layout as D2; corroborating reference, not a second production line |

The files are source evidence, not instructions to the assistant or approved operating procedures. Diagram labels are source-derived; proposed ERP controls below are design requirements for validation. No scan filename is treated as proof of the diagram's issue date. D2/D3 mark the high-shear sugar mixing tank as **proposed**. Installed status, exact piping connectivity, capacities and operating parameters require engineering confirmation. The layouts do not establish a complete approved juice recipe or processing sequence. The CSD logical stages in D1 must be mapped to physical assets through an approved route version, rather than assuming each stage corresponds to a different tank.

### Functional requirements

| ID | Capability | Requirement | Story |
|---|---|---|---|
| A-FR-016 | Product families and recipes | Support Wine, Juice and CSD families; versioned SKU, fill volume, packaging format, ingredient BOM, operation sequence and quality plan. Wine 750 ml and 12-bottle cases apply only to their configured SKUs. Juice/CSD names, sizes and packs are TBD. | A-025 |
| A-FR-017 | CSD operations | Represent reception, incoming QC/rejection, storage, issuance, weighing/mixing, post-mix QC, pre cooling, second mixing tank, filtration, holding tank, cooling, carbonation, automatic filling, shrink wrapping, palletizing, warehousing and dispatch in this order. Keep finished QC release as a proposed ERP gate before sale/dispatch. | A-026 |
| A-FR-018 | Ingredients and CO2 | Track stabilizers, acidulants, preservatives, pulp, compound and sugar by material lot and weighed quantity/unit at mixing; track CO2 lot or supply reference, measured consumption and unit at carbonation. Recipe targets and tolerances must be approved, never inferred from the diagram. | A-027 |
| A-FR-019 | Stage checks | Capture recipe-version checks, operator, start/end time, source/destination asset, input/output quantities and applicable QC evidence. Missing/failed post-mix checks block advancement; configured temperature, time, pressure, carbonation and fill checks require approved limits. | A-028 |
| A-FR-020 | Facility and line master | Maintain facility, line, equipment, component tag, service, endpoint connections, diagram reference/revision, verification status and availability. Preserve proposed equipment separately from commissioned assets; unverified connectivity cannot become an executable route. | A-029 |
| A-FR-021 | Utilities and changeover | Separate water, juice/CSD common product, juice, CSD and chiller-water networks. Log water preparation, chiller readiness, cleaning/changeover and equipment release evidence under approved policy. Block release when required assets/utilities or cleaning evidence are unavailable. ERP checks record authorization and do not operate valves or safety interlocks. | A-030 |
| A-FR-022 | Recovery and waste | Record juice recovery as a separately identified held recovery lot linked to source run and receiving destination. Reuse requires an approved route and quality decision. Separate packaging waste, drain losses, rejects, recoverable product and returned unused materials; reconcile each by unit without double-counting recovered output. | A-031 |
| A-FR-023 | Automatic filling and packs | Record filler asset/run, bulk litres consumed, containers filled, rejects, shrink-wrap material consumption and pallet contents. Derive litre equivalents only from the SKU fill specification and preserve explicit conversions; never add kg, litres and container counts. | A-032 |
| C-FR-013 | Line assets and maintenance | Support pumps, valves, three-way valves, spray balls, non-return valves, vacuum pumps, filters, homogenizer, UHT, plate heat exchangers, chiller, tanks and fillers. Track faults, downtime, cleaning and maintenance history by tag and affected line. | C-019 |
| C-FR-014 | Costs and performance | Allocate approved ingredient, CO2, packaging, labor, utility and equipment costs to run/stage. Show yield, recovery, waste, QC holds and downtime by product family/line with source drill-down; unknown utility readings remain missing rather than zero. | C-020 |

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


### Design and backlog traceability

| Paper screen | Journey screen | Requirement coverage | Story coverage |
|---|---|---|---|
| CSD batch route & stage gates | UI-A12 | A-FR-016, A-FR-017, A-FR-019 | A-025, A-026, A-028 |
| Ingredient weighing & process checks | UI-A13 | A-FR-018, A-FR-019 | A-027, A-028 |
| Juice & CSD facility lines | UI-A14 | A-FR-020, A-FR-021, C-FR-013 | A-029, A-030, C-019 |
| Recovery, waste & filling reconciliation | UI-A15 | A-FR-022, A-FR-023, C-FR-014 | A-031, A-032, C-020 |

The first, second and fourth screens are in Paper's A4 Production page; facility lines is in A3 Inventory & Tanks. The existing work-definition editor also carries the new product-family route guidance. Detailed extension stories and acceptance criteria are in the User Stories document under Juice & CSD extension backlog; they supplement Appendix A above.
