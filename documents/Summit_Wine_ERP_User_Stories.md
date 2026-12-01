# Summit Wine ERP — User Stories

**Version:** 1.1  
**Date:** 26 October 2026  
**Status:** Proposed backlog for client validation  
**Scope:** User stories only, grouped into the three agreed end-to-end business themes.

> **Priority:** P0 = foundational manufacturing release; P1 = enterprise rollout; P2 = future enhancement. Operational quantities and policies must be confirmed with Summit Wine.

## Theme A — Make & Trace

Supplier dispatch, receiving, quality, tank storage, approved wine/juice/CSD processing routes, filling, packaging, reconciliation and finished inventory.

### Epic: Master data

#### A-001 · P0

**User story:** As an administrator, I want to configure each wine, juice or CSD SKU and packaging specification so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** sKU, fill size, units and effective versions validated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Supplier

#### A-002 · P0

**User story:** As procurement, I want to record Dodoma Wine and approved purchase documents so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** supplier and purchase references linked.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Logistics

#### A-003 · P0

**User story:** As logistics, I want to schedule truck trips with planned load and ETA so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** capacity and trip identity stored.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Receiving

#### A-004 · P0

**User story:** As receiving, I want to reconcile dispatched vs measured litres so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** difference computed and evidenced.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### A-005 · P0

**User story:** As receiving, I want to post an incoming lot under QC hold so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** no available-for-production stock created.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Quality

#### A-006 · P0

**User story:** As a chemist, I want to record product-specific incoming test results so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** required fields, limits and version captured.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### A-007 · P0

**User story:** As a Quality Manager, I want to approve or hold a defined quantity so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** approved amount cannot exceed eligible scope.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Tank

#### A-008 · P0

**User story:** As a supervisor, I want to see tank physical volume and free usable capacity so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** tank balances reconciled with posted movements.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### A-009 · P0

**User story:** As an authorized operator, I want to transfer wine into an eligible tank so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** server checks capacity, compatibility and QC.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Genealogy

#### A-010 · P0

**User story:** As quality, I want to see all receipt lots contributing to a tank batch so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** mixing preserves source quantity links.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Production

#### A-011 · P0

**User story:** As a manager, I want to maintain versioned approved work definitions so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** work order retains exact effective version.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### A-012 · P0

**User story:** As a manager, I want to plan quantities and calculate variable materials so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** 750 ml and 12/case conversion correctly handled.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### A-013 · P0

**User story:** As a manager, I want to create, approve and release work orders so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** materials and readiness checked before release.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Execution

#### A-014 · P0

**User story:** As an operator, I want to record bottling run inputs and output so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** consumption references material and wine lots.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Finishing

#### A-015 · P0

**User story:** As a finishing operator, I want to record labels, stamps and cartons used so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** issued/used/damaged/returned reconciled.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Reconciliation

#### A-016 · P0

**User story:** As a supervisor, I want to reconcile litres, bottles and components so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** variances require disposition before closure.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Finished QC

#### A-017 · P0

**User story:** As quality, I want to release part of a finished lot so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** only released less reserved becomes available.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Genealogy

#### A-018 · P0

**User story:** As quality, I want to trace a finished lot backward and supplier lot forward so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** confirmed evidence links navigable.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Corrections

#### A-019 · P0

**User story:** As an approver, I want to reverse an incorrect posted movement so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** original record preserved; stock recalculated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Inventory

#### A-020 · P1

**User story:** As warehouse, I want to record case and pallet composition so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** aggregation supports split and repack events.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Quality

#### A-021 · P1

**User story:** As quality, I want to manage nonconformance and rework so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** holds and custody movements distinct.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Costing

#### A-022 · P1

**User story:** As finance, I want to analyze actual batch cost and yield variance so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** planned vs actual and output-adjusted variance distinct.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Traceability

#### A-023 · P1

**User story:** As quality, I want to open a recall investigation and containment task so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** affected quantities and locations listed.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Serialization

#### A-024 · P2

**User story:** As authorized staff, I want to link bottle IDs to lots and stamp records where approved so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** uniqueness and scan events validated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.


## Theme B — Sell & Settle

Finished inventory, customer orders, reservations, dispatch, delivery, invoicing and collection.

### Epic: CRM

#### B-001 · P1

**User story:** As sales, I want to create and update a customer account with delivery details so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** unique customer, contact and terms validated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Pricing

#### B-002 · P1

**User story:** As sales, I want to quote from an effective price list so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** price version and currency stored.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Approvals

#### B-003 · P1

**User story:** As a manager, I want to approve exceptional discounts and credit terms so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** approval before order release.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Orders

#### B-004 · P1

**User story:** As sales, I want to create a sales order with SKUs and requested quantities so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** unique order, line totals, requested date.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Availability

#### B-005 · P1

**User story:** As sales, I want to see only sale-eligible available quantities so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** held and reserved stock excluded.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Reservations

#### B-006 · P1

**User story:** As fulfillment, I want to reserve released lots for an approved order so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** reservation atomic and lot-aware.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Picking

#### B-007 · P1

**User story:** As warehouse, I want to pick and confirm exact finished lots so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** pick cannot exceed reservation/eligibility.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Packaging

#### B-008 · P1

**User story:** As warehouse, I want to scan or record case/pallet contents so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** split/repack history preserved.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Dispatch

#### B-009 · P1

**User story:** As logistics, I want to confirm shipment to a named customer so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** dispatch event posts stock movement once.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Delivery

#### B-010 · P1

**User story:** As logistics, I want to capture accepted quantity and POD separately so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** short/damaged delivery becomes exception.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Invoicing

#### B-011 · P1

**User story:** As accounting, I want to create a compliant invoice at approved posting point so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** source order/dispatch link and tax logic.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: AR

#### B-012 · P1

**User story:** As finance, I want to allocate payments to open invoices so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** no over-allocation without explicit credit handling.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Returns

#### B-013 · P1

**User story:** As customer service, I want to link complaint/return to shipment and lot so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** returned stock quarantined pending disposition.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Reporting

#### B-014 · P1

**User story:** As sales management, I want to review sales, orders and fill rate so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** metric definitions and filters visible.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Credit

#### B-015 · P2

**User story:** As finance, I want to enforce customer credit holds so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** override controlled and audited.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Distributor

#### B-016 · P2

**User story:** As distributor, I want to view my authorized orders and deliveries so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** tenant/customer data isolation.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Consumer

#### B-017 · P2

**User story:** As consumer, I want to scan a product code for approved information so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** scan does not falsely assert verified final ownership.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.


## Theme C — Run & Improve

Maintenance, workforce, costing, compliance, dashboards and management action.

### Epic: Assets

#### C-001 · P1

**User story:** As maintenance, I want to register equipment, location and status so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** unique asset and maintenance history.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Faults

#### C-002 · P1

**User story:** As an operator, I want to report equipment faults from a work order so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** fault linked to run, asset and downtime.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Maintenance

#### C-003 · P1

**User story:** As a manager, I want to schedule preventive maintenance so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** due tasks and accountable owner generated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Repairs

#### C-004 · P1

**User story:** As a technician, I want to record parts, labor and checks so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** spare stock and cost references updated.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Availability

#### C-005 · P1

**User story:** As production, I want to see equipment blocked for maintenance so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** unavailable asset cannot be assigned without override.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Workforce

#### C-006 · P1

**User story:** As HR, I want to manage employees, departments and shift rosters so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** shift assignments and status auditable.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Attendance

#### C-007 · P1

**User story:** As HR, I want to import biometric device events and resolve exceptions so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** employee matching and duplicate protection.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Payroll

#### C-008 · P1

**User story:** As payroll, I want to receive approved hours and overtime so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** only approved time records exported.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Costing

#### C-009 · P1

**User story:** As finance, I want to calculate material and conversion cost by batch so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** cost components reconcile to approved policy.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

#### C-010 · P1

**User story:** As finance, I want to distinguish spend variance from output-adjusted variance so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** formulas and actual output visible.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Accounting

#### C-011 · P1

**User story:** As accounting, I want to reconcile stock valuation with posted journals so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** differences surfaced with source references.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Quality

#### C-012 · P1

**User story:** As quality, I want to investigate nonconformance and track CAPA so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** containment, owner, evidence and verification.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Dashboards

#### C-013 · P1

**User story:** As management, I want to view KPIs with source drill-down so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** each KPI has owner, definition and freshness.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Alerts

#### C-014 · P1

**User story:** As a manager, I want to receive critical exception notifications so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** alerts are deduplicated and actionable.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Decisions

#### C-015 · P1

**User story:** As management, I want to assign and track improvement actions so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** owner, due date, outcome and audit trail.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Compliance

#### C-016 · P1

**User story:** As authorized staff, I want to retain tax-stamp and certification evidence so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** evidence linked to relevant lot/run/period.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Forecasting

#### C-017 · P2

**User story:** As management, I want to model demand and capacity scenarios so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** assumptions explicitly labeled.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.

### Epic: Integration

#### C-018 · P2

**User story:** As IT, I want to connect supported attendance and equipment devices so that the related business process is controlled and recorded.

**Acceptance criteria:**

- **Given** an authenticated user with the appropriate role and the required source records, **when** they perform this action, **then** device compatibility and error recovery tested.
- **Given** a user without the required permission, **when** they attempt the action, **then** the system denies the operation without changing posted records.
- **Given** a submitted transaction that fails a required business validation, **when** the server evaluates it, **then** the transaction is not posted and the user receives an actionable error.


## Backlog validation notes

- Confirm the final approval matrix, quality thresholds, tax-stamp handling, tank capacities, product specifications and accounting policies before implementation.
- A P0/P1/P2 designation is a proposed release priority, not a commitment of delivery dates.
- Acceptance criteria above are initial story-level checks; detailed test cases should be elaborated during sprint refinement.


## Juice & CSD extension backlog

**Added:** 26 October 2026. These stories extend the existing wine backlog. P0 means required before any Juice/CSD pilot, subject to agreed release sequencing. Requirements and source evidence are documented in the PRD diagram extension and journey specification section 13.

### A-025 · P0

**User story:** As a production administrator, I want to configure Wine, Juice and CSD SKUs with independent recipes, routes and packaging so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** a new CSD SKU is configured, **when** the action is validated, **then** its fill size, pack and route require explicit versions; wine defaults are not silently applied.
- **Given** a recipe or route is revised, **when** the related transaction is confirmed, **then** existing released work orders retain their original approved versions.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

### A-026 · P0

**User story:** As a production supervisor, I want to execute the CSD stages in the supplied process order so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** post-mix inspection is missing or failed, **when** the action is validated, **then** pre cooling is blocked and a hold is visible.
- **Given** the required checks pass, **when** the related transaction is confirmed, **then** the next authorized stage records operator, time, quantities and asset.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

### A-027 · P0

**User story:** As a mixing operator, I want to weigh ingredient lots and record CO2 supply consumption so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** an ingredient lot is held or actual weight exceeds approved tolerance, **when** the action is validated, **then** posting or progression is blocked with the affected lot and reason.
- **Given** valid materials and CO2 evidence are posted, **when** the related transaction is confirmed, **then** the run preserves lot/supply reference, actual quantity and unit without duplicate consumption.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

### A-028 · P0

**User story:** As a quality officer, I want to apply approved checks at mixing, cooling, carbonation and filling so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** a route has no approved required limit or test plan, **when** the action is validated, **then** it cannot be released for production.
- **Given** a required reading fails, **when** the related transaction is confirmed, **then** the affected quantity is held and progression requires the approved disposition workflow.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

### A-029 · P0

**User story:** As a facility engineer, I want to map tagged equipment and service connections to approved routes so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** an asset is proposed or a connection is unverified, **when** the action is validated, **then** it cannot satisfy production readiness.
- **Given** NRV labels repeat on the diagram, **when** the related transaction is confirmed, **then** separate internal identities retain their diagram-local references.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

### A-030 · P0

**User story:** As a production supervisor, I want to check water, chiller and cleaning readiness before release so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** the chiller is unavailable or required changeover evidence is missing, **when** the action is validated, **then** release is blocked with an actionable reason.
- **Given** readiness is confirmed, **when** the related transaction is confirmed, **then** actor, time, assets and approved policy evidence are retained without issuing plant control commands.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

### A-031 · P1

**User story:** As a quality supervisor, I want to segregate recovery, waste, rejects and unused returns so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** juice recovery is recorded, **when** the action is validated, **then** a held recovery lot links source run, quantity and destination.
- **Given** reuse is attempted before authorized release, **when** the related transaction is confirmed, **then** it is blocked; approved reuse later preserves genealogy and does not count recovery twice.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

### A-032 · P1

**User story:** As a filling operator, I want to reconcile automatic filling, shrink wrap and pallet contents so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** filled units and rejects are recorded, **when** the action is validated, **then** bulk litre equivalents use the SKU specification and packaging consumption remains separately stated.
- **Given** a pallet is split or repacked, **when** the related transaction is confirmed, **then** versioned contents and lot links update while QC holds continue to block dispatch.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

### C-019 · P1

**User story:** As a maintenance technician, I want to record faults and service by facility component tag so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** a required filler, filter, PHE, UHT or pump is unavailable, **when** the action is validated, **then** affected route readiness reflects the fault and downtime.
- **Given** maintenance returns equipment to service, **when** the related transaction is confirmed, **then** authorized verification and cleaning evidence are retained before availability changes.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

### C-020 · P1

**User story:** As a finance manager, I want to review ingredient, gas, utility and packaging cost by line and run so that production remains traceable and controlled.

**Acceptance criteria:**

- **Given** utility readings are missing, **when** the action is validated, **then** the cost view flags missing evidence rather than treating it as zero.
- **Given** a yield or waste KPI is opened, **when** the related transaction is confirmed, **then** it drills down to balanced quantities and approved cost allocations.
- Unauthorized actions are denied; repeated submission with the same request ID creates no duplicate posting; corrections retain the original evidence and audit link.

