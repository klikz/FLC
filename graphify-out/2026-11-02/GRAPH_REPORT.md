# Graph Report - FLC  (2026-10-29)

## Corpus Check
- 370 files · ~184,471 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 8, (none) 7, .work 1)

## Summary
- 2321 nodes · 8702 edges · 142 communities (81 shown, 61 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 171 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bad6f29a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m_zayavka.go
- frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx
- index.js
- github.com/gin-gonic/gin.Context
- context.Context
- frontend/src/App.jsx
- Repo
- frontend/src/services/api.js
- Repo
- frontend — копия/src/App.jsx
- frontend — копия/src/utils/moliya.js
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- ref_react
- frontend/package.json
- CashPayableDetailResponse
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- ZayavkaReportDetailPage.jsx
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- Card
- frontend/src/pages/ZayavkaAlertsPage.jsx
- frontend/src/contexts/AuthContext.jsx
- frontend/src/pages/TrackingCreatePage.jsx
- FLC deployment and operations
- roundMoney
- database/sql.Tx
- Info
- .listPayableClients
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- formatMoneyWithCny
- frontend — копия/src/utils/money.js
- frontend — копия/src/pages/TrackingCreatePage.jsx
- frontend — копия/src/services/api.js
- frontend — копия/package.json
- formatDateTime
- frontend — копия/src/pages/WarehouseExceptionsPage.jsx
- frontend — копия/src/pages/ZayavkaDocumentsPage.jsx
- frontend — копия/src/pages/MoliyaKirimPage.jsx
- ref_react_router_dom
- ServerModel
- frontend — копия/src/contexts/AuthContext.jsx
- users
- cash_movements
- frontend — копия/src/pages/MoliyaOmborPage.jsx
- Repo
- React + Vite
- ServerModel
- trackings
- Order (Zakaz) creation process
- ServerModel
- ServerModel
- fetchWarehouses
- agent_ledger_entries
- cargo_unit_costs
- ServerModel
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- ServerModel
- CLAUDE.md
- #root mount + /src/main.jsx module
- ServerModel
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- frontend — копия/src/contexts/ToastContext.jsx
- Repo
- frontend — копия/src/pages/TrackingListPage.jsx
- frontend — копия/src/pages/ZayavkaListPage.jsx
- dispatchWarehouseChiqimLineTx
- ChinaTruckSettings
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- frontend — копия/src/pages/ChinaTransitPage.jsx
- ServerModel
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- frontend/src/components/LongTextAssist.jsx
- frontend/src/utils/zayavkaExcel.js
- ToastContext.jsx
- frontend/src/utils/cargoPricing.js
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- ref_vitest
- frontend/src/utils/permissionGroups.js
- ServerModel
- React + Vite

## God Nodes (most connected - your core abstractions)
1. `Card()` - 98 edges
2. `Page()` - 87 edges
3. `PageHeader()` - 86 edges
4. `Skeleton()` - 83 edges
5. `EmptyState()` - 80 edges
6. `Button()` - 73 edges
7. `Field()` - 65 edges
8. `App()` - 52 edges
9. `formatDateTime()` - 52 edges
10. `roundMoney()` - 49 edges

## Surprising Connections (you probably didn't know these)
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `summarizeCashMovements()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash.go → backend/internal/store/r_money.go
- `sumPayableUnpaidTotals()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_list.go → backend/internal/store/r_money.go
- `sumAgentPayableUnpaidTotals()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_list.go → backend/internal/store/r_money.go
- `cashRegisterFromReceiverAdvances()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_list.go → backend/internal/store/r_money.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (142 total, 61 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.05
Nodes (105): loginAttempt, loginLimiter, main(), main(), StartSrv(), maxUploadSize(), newLoginLimiter(), requestTimeout() (+97 more)

### Community 1 - "frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.14
Nodes (40): Modal(), MoneyPairInputs(), canPayClientSource(), ledgerTypeLabel(), MoliyaChiqimDetailPage(), canPayClientRow(), clientPayLimit(), handleClientPay() (+32 more)

### Community 2 - "index.js"
Cohesion: 0.18
Nodes (19): KirimAcceptDialog(), QTY_FIELDS, IchkiKirimPage(), loadWarehouses(), KirimZayavkaDetailPage(), acceptWarehouseKirim(), acceptWarehouseTransferKirim(), fetchPendingWarehouseTransfers() (+11 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.09
Nodes (6): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.06
Nodes (18): Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User, UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, MeasurementUnit, Receiver (+10 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.07
Nodes (46): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+38 more)

### Community 6 - "Repo"
Cohesion: 0.07
Nodes (22): maskBalanceItemMoney(), maskBalanceItemsMoney(), maskCostSummary(), WarehouseException, ZayavkaAlertOverdueItem, ZayavkaAlertsResponse, Agent, CargoCostSummary (+14 more)

### Community 7 - "frontend/src/services/api.js"
Cohesion: 0.09
Nodes (33): RFC-3339, StarRating(), STARS, EMPTY, TruckFormDialog(), CommentCell(), FILTER_KEYS, RATED_OPTIONS (+25 more)

### Community 8 - "Repo"
Cohesion: 0.09
Nodes (16): maskTrackingCargoMoney(), Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine, amountsMatch() (+8 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.06
Nodes (47): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+39 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.13
Nodes (32): AGENT_SOURCE_SETTLE_KINDS, emptySummary, month, fileSections, getFileExtensionLabel(), isImageFile(), TrackingDetailPage(), load() (+24 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.06
Nodes (115): Modal(), AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource() (+107 more)

### Community 12 - "ref_react"
Cohesion: 0.11
Nodes (26): extensionLabel(), fileName(), isImagePath(), isPdfPath(), UploadedFilesCard(), useSignedUploadUrls(), FILE_SECTIONS, STATUS_TONE (+18 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 14 - "CashPayableDetailResponse"
Cohesion: 0.18
Nodes (10): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, CashPayableDetailResponse, CashPayableZayavka, Repo, summarizeAgentLedger(), TestSummarizeAgentLedger() (+2 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.16
Nodes (30): CargoItemsEditor(), init(), SuppliersPage(), init(), initialForm, ZayavkaCreatePage(), loadLookups(), LOCATION_ORDER (+22 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.09
Nodes (42): CargoItemsEditor(), useToast(), init(), init(), init(), loadCargo(), UserDetailPage(), loadData() (+34 more)

### Community 17 - "ZayavkaReportDetailPage.jsx"
Cohesion: 0.15
Nodes (24): Money2(), FILTERS, TrackingListPage(), zayavkaLabel(), UsdCurrencyPage(), load(), CostCells(), formatNumber() (+16 more)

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
Cohesion: 0.15
Nodes (50): InlineCreateCard(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), ChinaTruckSettingsPage(), KirimCreatePage(), loadCargo() (+42 more)

### Community 22 - "frontend/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.38
Nodes (10): EMPTY_DATA, getTransferStatusLabel(), OVERDUE_TYPES, ZayavkaAlertsPage(), ALERT_FILTERS, getEmptyAlertMessage(), getExceptionWarehouseLink(), getOverdueActionLink() (+2 more)

### Community 23 - "frontend/src/contexts/AuthContext.jsx"
Cohesion: 0.22
Nodes (10): AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser(), AdminRoute(), ProtectedRoute(), fetchProfile() (+2 more)

### Community 24 - "frontend/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.08
Nodes (59): ConfirmDialog(), HarajatlarCard(), setField(), ROWS, LoadCargoTable(), fx(), LoadSummaryStrip(), CapacityRow() (+51 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "roundMoney"
Cohesion: 0.10
Nodes (23): WarehouseLedgerEntry, ZayavkaCostBreakdown, ZayavkaReportDetail, ZayavkaReportFilter, clampSettle(), exclusiveCurrencyAmounts(), ledgerBudget(), receiverOwed() (+15 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.11
Nodes (19): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx(), Repo, Repo (+11 more)

### Community 28 - "Info"
Cohesion: 0.21
Nodes (3): ServerModel, isPasswordTooShort(), Info()

### Community 29 - ".listPayableClients"
Cohesion: 0.15
Nodes (13): CashPayableClient, applyPayableSideAmounts(), computeReceiverPosition(), Repo, normalizeSettleSide(), settlementKindFilter(), settleSideAllowsAgent(), settleSideAllowsWarehouse() (+5 more)

### Community 30 - "Repo"
Cohesion: 0.14
Nodes (11): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, parseCargoReadyAt() (+3 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.24
Nodes (10): LoginPage, Logo(), MenuColumns(), MenuItem(), Navbar(), loadAlerts(), isSectionActive(), NAV_SECTIONS (+2 more)

### Community 33 - "formatMoneyWithCny"
Cohesion: 0.19
Nodes (17): AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), ReceiverAccountPanel(), FinalStatusCell(), ReceiversPage(), moneyLabel(), deleteReceiver() (+9 more)

### Community 34 - "frontend — копия/src/utils/money.js"
Cohesion: 0.11
Nodes (33): BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime(), MetaCell(), TRANSFER_STATUS_LABELS (+25 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.09
Nodes (34): ConfirmDialog(), HarajatlarCard(), LoadSummaryStrip(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage() (+26 more)

### Community 36 - "frontend — копия/src/services/api.js"
Cohesion: 0.08
Nodes (34): MeasurementUnitsPage(), init(), RegionsPage(), UserDetailPage(), loadData(), UsersPage(), init(), YurTypesPage() (+26 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "formatDateTime"
Cohesion: 0.31
Nodes (12): BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection(), ZayavkaCargoDetailPage(), load(), fetchZayavkaCargoDetail() (+4 more)

### Community 39 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.19
Nodes (20): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), STATUS_LABELS, downloadCsv(), WarehouseExceptionsPage(), load() (+12 more)

### Community 40 - "frontend — копия/src/pages/ZayavkaDocumentsPage.jsx"
Cohesion: 0.21
Nodes (15): useSignedUploadUrls(), loadCargo(), load(), documentSections, getFileExtensionLabel(), getFileKind(), isImageFile(), isPdfFile() (+7 more)

### Community 41 - "frontend — копия/src/pages/MoliyaKirimPage.jsx"
Cohesion: 0.16
Nodes (21): emptySummary, MoliyaKirimPage(), applyReceiverUnpaid(), handleCreate(), handleVoid(), load(), loadFormUnpaid(), loadUnpaid() (+13 more)

### Community 42 - "ref_react_router_dom"
Cohesion: 0.11
Nodes (47): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSource() (+39 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "frontend — копия/src/contexts/AuthContext.jsx"
Cohesion: 0.14
Nodes (22): Logo(), AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser(), useAuth(), IchkiKirimPage() (+14 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "frontend — копия/src/pages/MoliyaOmborPage.jsx"
Cohesion: 0.17
Nodes (17): MoliyaSummary(), MoliyaChiqimPage(), handleVoid(), load(), loadPayable(), refreshPayable(), emptySummary, MoliyaOmborPage() (+9 more)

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

### Community 55 - "fetchWarehouses"
Cohesion: 0.13
Nodes (24): useToast(), BalansPage(), loadBalance(), loadWarehouses(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT (+16 more)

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
Cohesion: 0.17
Nodes (20): AppLayout(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue(), Navbar() (+12 more)

### Community 67 - "frontend — копия/src/contexts/ToastContext.jsx"
Cohesion: 0.48
Nodes (5): ToastContext, ToastProvider(), registerToastHandlers(), createSafeId(), isSecureContext()

### Community 68 - "Repo"
Cohesion: 0.11
Nodes (18): RateTripRequest, SaveTruckRequest, Truck, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot() (+10 more)

### Community 69 - "frontend — копия/src/pages/TrackingListPage.jsx"
Cohesion: 0.29
Nodes (9): FILTERS, TrackingListPage(), init(), zayavkaLabel(), fetchTrackings(), getArrivalStatus(), parseDay(), now (+1 more)

### Community 70 - "frontend — копия/src/pages/ZayavkaListPage.jsx"
Cohesion: 0.60
Nodes (4): ZayavkaListPage(), init(), fetchActiveZayavkas(), formatStatusProgress()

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

### Community 78 - "frontend — копия/src/pages/ChinaTransitPage.jsx"
Cohesion: 0.70
Nodes (4): ChinaTransitPage(), load(), statusLabel(), fetchInTransitWarehouseTransfers()

### Community 85 - "frontend/src/components/LongTextAssist.jsx"
Cohesion: 0.42
Nodes (7): AppLayout(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.18
Nodes (14): downloadCargoTemplate(), findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, downloadCargoTemplate() (+6 more)

### Community 131 - "ToastContext.jsx"
Cohesion: 0.48
Nodes (5): ToastContext, ToastProvider(), registerToastHandlers(), createSafeId(), isSecureContext()

### Community 133 - "frontend/src/utils/cargoPricing.js"
Cohesion: 0.36
Nodes (9): allocateAmountByCW(), buildPricedCargoLines(), computeChargeableShares(), scaleCargoLoad(), summarizeLoad(), formatCnyApprox(), roundMoney(), toCny() (+1 more)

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
- **203 isolated node(s):** `logistics-backend`, `ServerModel`, `AddTrackingExtraCostRequest`, `UpdateTripArrivalRequest`, `LoginRequest` (+198 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 338 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **61 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `fetchWarehouses()` connect `fetchWarehouses` to `frontend — копия/src/pages/TrackingCreatePage.jsx`, `frontend — копия/src/services/api.js`, `frontend — копия/src/pages/WarehouseExceptionsPage.jsx`, `frontend — копия/src/contexts/AuthContext.jsx`, `frontend — копия/src/pages/MoliyaOmborPage.jsx`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `AddTrackingExtraCostRequest` to the rest of the system?**
  _203 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.0513185353822804 - nodes in this community are weakly interconnected._
- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Should `frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14482029598308668 - nodes in this community are weakly interconnected._
- **Why does `Run()` connect `m_zayavka.go` to `Info`, `context.Context`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `github.com/gin-gonic/gin.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.09009009009009009 - nodes in this community are weakly interconnected._