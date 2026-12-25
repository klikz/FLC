# Graph Report - FLC  (2026-10-26)

## Corpus Check
- 364 files · ~181,249 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 8, (none) 7, .work 1)

## Summary
- 2289 nodes · 8462 edges · 148 communities (80 shown, 68 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 165 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bad6f29a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m_zayavka.go
- frontend — копия/src/utils/moliya.js
- Button
- github.com/gin-gonic/gin.Context
- context.Context
- frontend/src/App.jsx
- Repo
- frontend/src/services/api.js
- Repo
- frontend — копия/src/App.jsx
- logger.go
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- ref_react
- frontend/package.json
- roundMoney
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- api/main.go
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- Card
- index.js
- frontend/src/contexts/AuthContext.jsx
- frontend/src/pages/TrackingCreatePage.jsx
- FLC deployment and operations
- testing.T
- database/sql.Tx
- Info
- .listPayableClients
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- frontend/src/utils/utils.test.js
- frontend — копия/src/utils/money.js
- frontend — копия/src/pages/TrackingCreatePage.jsx
- frontend — копия/src/services/api.js
- frontend — копия/package.json
- frontend — копия/src/pages/UserDetailPage.jsx
- frontend — копия/src/pages/WarehouseExceptionsPage.jsx
- frontend — копия/src/pages/TrackingDetailPage.jsx
- r_cash_waterfall.go
- Fields
- ServerModel
- frontend — копия/src/contexts/AuthContext.jsx
- users
- cash_movements
- receiverSourceOwedSQL
- Repo
- React + Vite
- ServerModel
- trackings
- Order (Zakaz) creation process
- ServerModel
- ServerModel
- frontend — копия/src/pages/ChiqimCreatePage.jsx
- agent_ledger_entries
- cargo_unit_costs
- ServerModel
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- .AgentLedgerReport
- CLAUDE.md
- #root mount + /src/main.jsx module
- CashAmountExceedsError
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- ref_react_router_dom
- Repo
- frontend — копия/src/pages/TrackingListPage.jsx
- .UpdateUzbekistanTruckSettings
- dispatchWarehouseChiqimLineTx
- ChinaTruckSettings
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- ServerModel
- api.go
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- frontend/src/components/LongTextAssist.jsx
- frontend/src/utils/zayavkaExcel.js
- ToastContext.jsx
- maskCostSummary
- frontend/src/utils/cargoPricing.js
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- HScrollList.jsx
- .AdminDashboard
- frontend/src/utils/permissionGroups.js
- ServerModel
- React + Vite
- HomePage
- frontend/src/pages/NotFoundPage.jsx
- CreateTrackingRequest
- CreateWarehouseTransferRequest

## God Nodes (most connected - your core abstractions)
1. `Card()` - 94 edges
2. `Page()` - 83 edges
3. `PageHeader()` - 82 edges
4. `Skeleton()` - 79 edges
5. `EmptyState()` - 76 edges
6. `Button()` - 73 edges
7. `Field()` - 63 edges
8. `formatDateTime()` - 52 edges
9. `App()` - 50 edges
10. `App()` - 48 edges

## Surprising Connections (you probably didn't know these)
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `TestResolveCashKindMutual()` --calls--> `resolveCashKind()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `summarizeCashMovements()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash.go → backend/internal/store/r_money.go
- `sumPayableUnpaidTotals()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_list.go → backend/internal/store/r_money.go
- `sumAgentPayableUnpaidTotals()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_list.go → backend/internal/store/r_money.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (148 total, 68 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.25
Nodes (16): AddTrackingExtraCostRequest, AddWarehouseTransferExtraCostRequest, ChangePermissionRequest, CreateAgentRequest, CreateMeasurementUnitRequest, CreateReceiverRequest, CreateRegionRequest, CreateSupplierRequest (+8 more)

### Community 1 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.05
Nodes (118): AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource(), ledgerTypeLabel() (+110 more)

### Community 2 - "Button"
Cohesion: 0.18
Nodes (22): KirimAcceptDialog(), Logo(), useAuth(), ChinaTruckSettingsPage(), load(), IchkiKirimPage(), KirimZayavkaDetailPage(), LoginPage() (+14 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.08
Nodes (6): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.06
Nodes (15): Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User, MeasurementUnit, Receiver, Region, Supplier (+7 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.09
Nodes (42): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+34 more)

### Community 6 - "Repo"
Cohesion: 0.07
Nodes (20): maskBalanceItemMoney(), maskBalanceItemsMoney(), WarehouseException, ZayavkaAlertOverdueItem, ZayavkaAlertsResponse, Agent, Warehouse, WarehouseBalanceItem (+12 more)

### Community 7 - "frontend/src/services/api.js"
Cohesion: 0.09
Nodes (37): RFC-3339, ConfirmDialog(), StarRating(), STARS, useToast(), CommentCell(), FILTER_KEYS, RATED_OPTIONS (+29 more)

### Community 8 - "Repo"
Cohesion: 0.09
Nodes (16): maskTrackingCargoMoney(), Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine, amountsMatch() (+8 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.07
Nodes (44): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+36 more)

### Community 10 - "logger.go"
Cohesion: 0.07
Nodes (25): loginAttempt, loginLimiter, main(), StartSrv(), maxUploadSize(), newLoginLimiter(), requestTimeout(), Debug() (+17 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (118): Modal(), AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource() (+110 more)

### Community 12 - "ref_react"
Cohesion: 0.08
Nodes (44): fx(), LoadSummaryStrip(), extensionLabel(), fileName(), isImagePath(), isPdfPath(), UploadedFilesCard(), useSignedUploadUrls() (+36 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 14 - "roundMoney"
Cohesion: 0.10
Nodes (24): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, CashPayableDetailResponse, CashPayableZayavka, WarehouseLedgerEntry, Repo, summarizeAgentLedger() (+16 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.10
Nodes (43): CargoItemsEditor(), MeasurementUnitsPage(), init(), init(), RegionsPage(), init(), SuppliersPage(), init() (+35 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.12
Nodes (41): CargoItemsEditor(), BALANCE_STATUS_LABELS, ExceptionTable(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection(), ZayavkaCargoDetailPage(), load() (+33 more)

### Community 17 - "api/main.go"
Cohesion: 0.12
Nodes (14): main(), applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors(), Connect() (+6 more)

### Community 18 - "ServerModel"
Cohesion: 0.12
Nodes (6): defaultChiqimKinds(), defaultKirimKinds(), defaultOmborKinds(), ServerModel, parseCashFilter(), respondCashCreated()

### Community 19 - "Backend checks job (go test, vet)"
Cohesion: 0.40
Nodes (6): Backend checks job (go test, vet), CI Workflow, FLC_TEST_DATABASE_DSN, Frontend checks job (npm ci, lint, test, build), Migration integration test (internal/migrations), Postgres 16 test service (flc_test)

### Community 20 - "zayavkas"
Cohesion: 0.16
Nodes (18): zayavkas, measurement_units, zayavka_cargo_items, zayavka_vehicle_documents, warehouses, warehouse_kirim_items, warehouse_balance_items, warehouse_exceptions (+10 more)

### Community 21 - "Card"
Cohesion: 0.11
Nodes (52): InlineCreateCard(), LoadCargoTable(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), MeasurementUnitsPage() (+44 more)

### Community 22 - "index.js"
Cohesion: 0.18
Nodes (24): FILTERS, TrackingListPage(), zayavkaLabel(), EMPTY_DATA, getTransferStatusLabel(), OVERDUE_TYPES, ZayavkaAlertsPage(), fetchTrackings() (+16 more)

### Community 23 - "frontend/src/contexts/AuthContext.jsx"
Cohesion: 0.22
Nodes (10): AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser(), AdminRoute(), ProtectedRoute(), fetchProfile() (+2 more)

### Community 24 - "frontend/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.11
Nodes (34): HarajatlarCard(), setField(), ROWS, CapacityRow(), formatNum(), TruckCapacityMeter(), ratingMeta(), TruckPicker() (+26 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "testing.T"
Cohesion: 0.08
Nodes (25): TestUploadSignatureDependsOnPathAndExpiry(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TruckTrip, TruckTripFilter, TruckTripSummary, cashPayableItemOpen(), setupPayFixture() (+17 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.11
Nodes (19): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx(), Repo, Repo (+11 more)

### Community 28 - "Info"
Cohesion: 0.19
Nodes (4): ServerModel, isPasswordTooShort(), Info(), Warn()

### Community 29 - ".listPayableClients"
Cohesion: 0.15
Nodes (14): CashPayableClient, applyPayableSideAmounts(), computeReceiverPosition(), Repo, normalizeSettleSide(), receiverOwed(), settlementKindFilter(), settleSideAllowsAgent() (+6 more)

### Community 30 - "Repo"
Cohesion: 0.15
Nodes (10): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, resolveZayavkaVolumeM3() (+2 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.32
Nodes (8): MenuColumns(), MenuItem(), Navbar(), loadAlerts(), isSectionActive(), NAV_SECTIONS, fetchZayavkaAlerts(), roleLabels

### Community 33 - "frontend/src/utils/utils.test.js"
Cohesion: 0.31
Nodes (7): errorMessages, getErrorMessage(), getSuccessMessage(), successMessages, translateMessage(), getLoadStatusLabel(), formatStatusProgress()

### Community 34 - "frontend — копия/src/utils/money.js"
Cohesion: 0.10
Nodes (37): LoadSummaryStrip(), Modal(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime() (+29 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.10
Nodes (36): HarajatlarCard(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), BalansPage(), loadBalance(), loadWarehouses(), STATUS_LABELS (+28 more)

### Community 36 - "frontend — копия/src/services/api.js"
Cohesion: 0.07
Nodes (34): AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), ChinaTransitPage(), load(), statusLabel(), KirimCreatePage() (+26 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.13
Nodes (27): UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection(), ZayavkaCargoDetailPage() (+19 more)

### Community 39 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.14
Nodes (25): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), downloadCsv(), WarehouseExceptionsPage(), load(), fetchAgentReport() (+17 more)

### Community 40 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.13
Nodes (24): ConfirmDialog(), useSignedUploadUrls(), loadCargo(), fileSections, getFileExtensionLabel(), isImageFile(), TrackingDetailPage(), moneyLabel() (+16 more)

### Community 41 - "r_cash_waterfall.go"
Cohesion: 0.22
Nodes (12): splitAdvanceThenCash(), TestAllocateSettleToReceiversBySideShare(), allocateAdvanceToUnpaid(), allocateSettleToReceivers(), siblingLinkPlan(), TestAllocateAdvanceToUnpaid(), TestAllocateSettleToReceivers(), TestSiblingLinkPlan() (+4 more)

### Community 42 - "Fields"
Cohesion: 0.15
Nodes (28): QTY_FIELDS, EMPTY, TruckFormDialog(), AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BalansPage() (+20 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "frontend — копия/src/contexts/AuthContext.jsx"
Cohesion: 0.15
Nodes (19): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+11 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 48 - "Repo"
Cohesion: 0.10
Nodes (29): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableItem, CashPayableResponse, CashReceiverParty, PartyAdvanceBalance, cashKindAffectsCashIn() (+21 more)

### Community 49 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 50 - "ServerModel"
Cohesion: 0.20
Nodes (4): ServerModel, isAllowedTransferFileType(), listTransferFilesByType(), maskTransferMoney()

### Community 51 - "trackings"
Cohesion: 0.22
Nodes (9): tracking_cargo_items, trackings, zayavka_statuses, zayavka_statuses_load_rule_active_uidx, tracking_cargo_items_cargo_tracking_idx, trackings_zayavka_warehouse_idx, zayavka_statuses_load_rule_active_uidx, trackings_expected_arrival_idx (+1 more)

### Community 52 - "Order (Zakaz) creation process"
Cohesion: 0.50
Nodes (4): New Tracking form (loading date, truck info, yuan costs, docs, zayavka select), Order (Zakaz) creation process, Order types: finished product, spare parts (raw), equipment, /zayavka/royhat list (supplier, receiver columns)

### Community 53 - "ServerModel"
Cohesion: 0.27
Nodes (4): ServerModel, isAllowedTrackingFileType(), listTrackingFilesByType(), maskTrackingMoney()

### Community 54 - "ServerModel"
Cohesion: 0.22
Nodes (5): ServerModel, isAllowedTruckFileType(), listTruckFilesByType(), parseTripRef(), parseTruckID()

### Community 55 - "frontend — копия/src/pages/ChiqimCreatePage.jsx"
Cohesion: 0.21
Nodes (13): ToastContext, ToastProvider(), useToast(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT, formatDateTime() (+5 more)

### Community 56 - "agent_ledger_entries"
Cohesion: 0.29
Nodes (7): agents, agents_name_type_active_uidx, agent_ledger_agent_created_idx, agent_ledger_entries, agent_ledger_exception_charge_uidx, agent_ledger_tracking_charge_uidx, agent_ledger_type_created_idx

### Community 57 - "cargo_unit_costs"
Cohesion: 0.27
Nodes (8): cargo_unit_costs, cargo_unit_costs_agent_created_idx, cargo_unit_costs_cargo_created_idx, cargo_unit_costs_tracking_idx, china_truck_settings, agent_ledger_entries_transfer_charge_uidx, cargo_unit_costs_transfer_idx, uzbekistan_truck_settings

### Community 58 - "ServerModel"
Cohesion: 0.22
Nodes (3): ServerModel, FromContext(), L()

### Community 59 - ".signUploadURL"
Cohesion: 0.31
Nodes (4): escapeUploadPath(), ServerModel, safeUploadPath(), TestSafeUploadPath()

### Community 60 - "warehouse_transfer_lines"
Cohesion: 0.33
Nodes (8): warehouse_transfer_lines, warehouse_transfer_lines_balance_idx, warehouse_transfer_lines_zayavka_idx, warehouse_transfers, warehouse_transfers_to_status_idx, warehouse_transfer_lines_balance_open_idx, warehouse_transfer_lines_cargo_idx, warehouse_transfer_lines_transfer_idx

### Community 61 - "warehouse_ledger_entries"
Cohesion: 0.33
Nodes (7): cash_movements_warehouse_created_idx, warehouse_ledger_entries, warehouse_ledger_tracking_charge_uidx, warehouse_ledger_transfer_charge_uidx, warehouse_ledger_warehouse_created_idx, warehouse_ledger_tracking_extra_uidx, warehouse_ledger_transfer_extra_uidx

### Community 66 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

### Community 67 - "ref_react_router_dom"
Cohesion: 0.19
Nodes (14): loadWarehouses(), loadWarehouses(), loadWarehouses(), KirimCreatePage(), loadCargo(), loadWarehouses(), PAGE_COPY, WarehousesPage() (+6 more)

### Community 68 - "Repo"
Cohesion: 0.11
Nodes (18): RateTripRequest, SaveTruckRequest, Truck, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot() (+10 more)

### Community 69 - "frontend — копия/src/pages/TrackingListPage.jsx"
Cohesion: 0.29
Nodes (9): FILTERS, TrackingListPage(), init(), zayavkaLabel(), fetchTrackings(), getArrivalStatus(), parseDay(), now (+1 more)

### Community 70 - ".UpdateUzbekistanTruckSettings"
Cohesion: 0.40
Nodes (3): UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, Repo

### Community 71 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 72 - "ChinaTruckSettings"
Cohesion: 0.33
Nodes (4): CargoUnitCost, ChinaTruckSettings, UpdateChinaTruckSettingsRequest, Repo

### Community 73 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 74 - "warehouse_kirim_transactions"
Cohesion: 0.50
Nodes (3): warehouse_kirim_transactions, warehouse_kirim_transactions_warehouse_accepted_idx, warehouse_kirim_transactions_kirim_item_idx

### Community 75 - "warehouse_gdn_lines"
Cohesion: 0.70
Nodes (4): warehouse_chiqim_transactions, warehouse_chiqim_transactions_warehouse_dispatched_idx, warehouse_gdn, warehouse_gdn_lines

### Community 76 - "package.json"
Cohesion: 0.40
Nodes (4): name, private, scripts, dev

### Community 79 - "api.go"
Cohesion: 0.20
Nodes (3): TestMoneyPairExclusive(), moneyPair(), TestMoneyPair()

### Community 85 - "frontend/src/components/LongTextAssist.jsx"
Cohesion: 0.42
Nodes (7): AppLayout(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.19
Nodes (13): downloadCargoTemplate(), findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, findHeaderIndex() (+5 more)

### Community 131 - "ToastContext.jsx"
Cohesion: 0.48
Nodes (5): ToastContext, ToastProvider(), registerToastHandlers(), createSafeId(), isSecureContext()

### Community 133 - "frontend/src/utils/cargoPricing.js"
Cohesion: 0.67
Nodes (5): allocateAmountByCW(), buildPricedCargoLines(), computeChargeableShares(), scaleCargoLoad(), summarizeLoad()

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

## Knowledge Gaps
- **203 isolated node(s):** `logistics-backend`, `ServerModel`, `ServerModel`, `AddTrackingExtraCostRequest`, `UpdateTripArrivalRequest` (+198 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 337 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **68 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `formatMoneyWithCny()` connect `frontend — копия/src/utils/moliya.js` to `frontend — копия/src/pages/TrackingDetailPage.jsx`, `frontend — копия/src/pages/TrackingCreatePage.jsx`, `frontend — копия/src/pages/WarehouseExceptionsPage.jsx`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `ServerModel` to the rest of the system?**
  _203 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `frontend — копия/src/utils/moliya.js` be split into smaller, more focused modules?**
  _Cohesion score 0.053510226644555 - nodes in this community are weakly interconnected._
- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `github.com/gin-gonic/gin.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.08292682926829269 - nodes in this community are weakly interconnected._
- **Why does `MoliyaMovementsTable()` connect `frontend/src/pages/MoliyaChiqimDetailPage.jsx` to `frontend/src/pages/ZayavkaDetailPage.jsx`, `Button`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `context.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.06229508196721312 - nodes in this community are weakly interconnected._