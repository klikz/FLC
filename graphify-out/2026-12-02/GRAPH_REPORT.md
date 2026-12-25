# Graph Report - FLC  (2026-12-01)

## Corpus Check
- 394 files · ~199,857 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: .css 9, (none) 7, .work 1)

## Summary
- 2488 nodes · 9510 edges · 149 communities (89 shown, 60 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 206 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bad6f29a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m_zayavka.go
- GpsTestPage.jsx
- frontend — копия/src/services/api.js
- github.com/gin-gonic/gin.Context
- context.Context
- frontend/src/App.jsx
- Repo
- fetchWarehouses
- .UpdateTracking
- frontend — копия/src/App.jsx
- frontend — копия/src/pages/MoliyaChiqimPage.jsx
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- frontend/src/pages/TrackingDetailPage.jsx
- frontend/package.json
- frontend — копия/src/utils/money.js
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- WarehouseException
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- Card
- seed_demo.py
- Button
- ref_react
- FLC deployment and operations
- Store
- database/sql.Tx
- Info
- Repo
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- Client
- Field
- frontend — копия/src/pages/TrackingCreatePage.jsx
- frontend — копия/src/pages/MoliyaKirimPage.jsx
- frontend — копия/package.json
- Utils
- frontend — копия/src/utils/moliya.js
- CashPayableDetailResponse
- dispatchWarehouseChiqimLineTx
- ZayavkaDocumentsPage.jsx
- ServerModel
- frontend — копия/src/pages/TrackingDetailPage.jsx
- users
- cash_movements
- testing.T
- AgentLedgerEntry
- React + Vite
- ServerModel
- trackings
- Order (Zakaz) creation process
- ServerModel
- ServerModel
- frontend/src/pages/ZayavkaAlertsPage.jsx
- agent_ledger_entries
- cargo_unit_costs
- ServerModel
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- frontend — копия/src/utils/utils.test.js
- CLAUDE.md
- #root mount + /src/main.jsx module
- frontend — копия/src/pages/UserDetailPage.jsx
- frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx
- frontend — копия/src/contexts/AuthContext.jsx
- Repo
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- allocateSettleToReceivers
- roundMoney
- StartSrv
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- formatMoneyWithCny
- loginLimiter
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- .UpdateUzbekistanTruckSettings
- frontend/src/utils/zayavkaExcel.js
- summarizeCashMovements
- config.go
- New
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- ServerModel
- frontend/src/services/api.js
- frontend/src/utils/permissionGroups.js
- Page
- React + Vite
- .AdminDashboard
- .Dashboard
- ChinaTruckSettings
- .UzbekistanTruckSettingsGet
- .listPayableClients

## God Nodes (most connected - your core abstractions)
1. `Card()` - 105 edges
2. `Page()` - 89 edges
3. `PageHeader()` - 88 edges
4. `EmptyState()` - 85 edges
5. `Skeleton()` - 85 edges
6. `Button()` - 78 edges
7. `Field()` - 68 edges
8. `roundMoney()` - 56 edges
9. `App()` - 52 edges
10. `Badge()` - 52 edges

## Surprising Connections (you probably didn't know these)
- `StartSrv()` --calls--> `requestTimeout()`  [INFERRED]
  backend/internal/api/api.go → backend/internal/api/security_middleware.go
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `summarizeCashMovements()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash.go → backend/internal/store/r_money.go
- `agentAdvanceBalance()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_agent_advance.go → backend/internal/store/r_money.go
- `sumAgentAdvances()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_agent_advance.go → backend/internal/store/r_money.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (149 total, 60 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.11
Nodes (38): gpsPoint, maskCostSummary(), TruckTrip, TruckTripFilter, TruckTripSummary, CargoCostSummary, ZayavkaReportResponse, cashPayableItemOpen() (+30 more)

### Community 1 - "GpsTestPage.jsx"
Cohesion: 0.24
Nodes (12): BASE_LAYERS, DEFAULT_CENTER, FitBounds(), GpsTestPage(), labelIcon(), markerIcon, readSavedLayer(), RememberLayer() (+4 more)

### Community 2 - "frontend — копия/src/services/api.js"
Cohesion: 0.08
Nodes (27): ChinaTransitPage(), load(), statusLabel(), MeasurementUnitsPage(), init(), UsersPage(), init(), PAGE_COPY (+19 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.07
Nodes (7): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.06
Nodes (16): Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User, MeasurementUnit, Receiver, Region, Supplier (+8 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.06
Nodes (56): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+48 more)

### Community 6 - "Repo"
Cohesion: 0.09
Nodes (15): maskBalanceItemMoney(), maskBalanceItemsMoney(), Agent, Warehouse, WarehouseBalanceItem, WarehouseBalanceItemDetail, WarehouseCargoItem, WarehouseChiqimHistoryItem (+7 more)

### Community 7 - "fetchWarehouses"
Cohesion: 0.10
Nodes (38): BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime(), MetaCell(), TRANSFER_STATUS_LABELS (+30 more)

### Community 8 - ".UpdateTracking"
Cohesion: 0.08
Nodes (22): loginAttempt, maskTrackingCargoMoney(), GpsTrackPoint, CreateTrackingRequest, Tracking, TrackingCargoItem, TrackingExtraCostEntry, Repo (+14 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.07
Nodes (44): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+36 more)

### Community 10 - "frontend — копия/src/pages/MoliyaChiqimPage.jsx"
Cohesion: 0.14
Nodes (22): MoliyaSummary(), AGENT_SOURCE_SETTLE_KINDS, emptySummary, MoliyaChiqimPage(), handleVoid(), load(), loadPayable(), refreshPayable() (+14 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (124): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+116 more)

### Community 12 - "frontend/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.11
Nodes (32): fx(), LoadSummaryStrip(), extensionLabel(), fileName(), isImagePath(), isPdfPath(), UploadedFilesCard(), useSignedUploadUrls() (+24 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.05
Nodes (38): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom (+30 more)

### Community 14 - "frontend — копия/src/utils/money.js"
Cohesion: 0.11
Nodes (36): LoadSummaryStrip(), ChinaTruckSettingsPage(), load(), IchkiKirimPage(), loadWarehouses(), KirimZayavkaDetailPage(), isImagePath(), TransferDetailPage() (+28 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.14
Nodes (33): CargoItemsEditor(), RegionsPage(), init(), SuppliersPage(), init(), initialForm, ZayavkaCreatePage(), loadLookups() (+25 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.15
Nodes (32): CargoItemsEditor(), ConfirmDialog(), loadCargo(), initialForm, ZayavkaCreatePage(), loadLookups(), LOCATION_COLORS, LOCATION_ORDER (+24 more)

### Community 17 - "WarehouseException"
Cohesion: 0.12
Nodes (17): DashboardAlerts, DashboardFinance, DashboardParty, DashboardTruck, DashboardTrucks, DashboardWarehouses, WarehouseException, ZayavkaAlertOverdueItem (+9 more)

### Community 18 - "ServerModel"
Cohesion: 0.13
Nodes (7): defaultChiqimKinds(), defaultKirimKinds(), defaultOmborKinds(), ServerModel, parseCashFilter(), respondCashCreated(), CashMovementFilter

### Community 19 - "Backend checks job (go test, vet)"
Cohesion: 0.40
Nodes (6): Backend checks job (go test, vet), CI Workflow, FLC_TEST_DATABASE_DSN, Frontend checks job (npm ci, lint, test, build), Migration integration test (internal/migrations), Postgres 16 test service (flc_test)

### Community 20 - "zayavkas"
Cohesion: 0.16
Nodes (18): zayavkas, measurement_units, zayavka_cargo_items, zayavka_vehicle_documents, warehouses, warehouse_kirim_items, warehouse_balance_items, warehouse_exceptions (+10 more)

### Community 21 - "Card"
Cohesion: 0.08
Nodes (66): InlineCreateCard(), LoadCargoTable(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), AlertsCard(), FinanceCard() (+58 more)

### Community 22 - "seed_demo.py"
Cohesion: 0.14
Nodes (9): call(), client_debt_phase(), day(), ensure_named(), login(), main(), money(), print_dashboard() (+1 more)

### Community 23 - "Button"
Cohesion: 0.12
Nodes (39): KirimAcceptDialog(), QTY_FIELDS, useAuth(), AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BalansPage() (+31 more)

### Community 24 - "ref_react"
Cohesion: 0.08
Nodes (45): buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), CapacityRow(), formatNum(), TruckCapacityMeter(), ratingMeta() (+37 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "Store"
Cohesion: 0.16
Nodes (13): main(), Connect(), TestFreshDatabaseMigrations(), Run(), All(), Apply(), amountsMatch(), TestUpdateTracking() (+5 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.09
Nodes (25): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, lockAgentTx(), ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx() (+17 more)

### Community 28 - "Info"
Cohesion: 0.12
Nodes (10): ServerModel, ServerModel, isPasswordTooShort(), Debug(), Error(), extractResponseError(), GinMiddleware(), Info() (+2 more)

### Community 29 - "Repo"
Cohesion: 0.13
Nodes (21): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableItem, CashPayableResponse, CashReceiverParty, PartyAdvanceBalance, sumAgentAdvances() (+13 more)

### Community 30 - "Repo"
Cohesion: 0.15
Nodes (10): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, resolveZayavkaVolumeM3() (+2 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.06
Nodes (42): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+34 more)

### Community 33 - "Client"
Cohesion: 0.23
Nodes (5): Client, isTokenError(), Device, envelope, Location

### Community 34 - "Field"
Cohesion: 0.23
Nodes (16): EMPTY, TruckFormDialog(), ChinaTruckSettingsPage(), load(), UsdCurrencyPage(), load(), UzbekistanTruckSettingsPage(), load() (+8 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.09
Nodes (33): ConfirmDialog(), HarajatlarCard(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init() (+25 more)

### Community 36 - "frontend — копия/src/pages/MoliyaKirimPage.jsx"
Cohesion: 0.13
Nodes (32): canPayClientRow(), clientPayLimit(), openClientPay(), openPay(), emptySummary, MoliyaKirimPage(), applyReceiverUnpaid(), handleCreate() (+24 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "Utils"
Cohesion: 0.33
Nodes (3): ParsedToken, fmtAny(), Utils

### Community 39 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.17
Nodes (20): AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), ReceiverAccountPanel(), advanceUsage(), agentPaidCny(), agentPaidUsd(), ALL_CASH_KINDS (+12 more)

### Community 40 - "CashPayableDetailResponse"
Cohesion: 0.24
Nodes (5): CashPayableDetailResponse, CashPayableZayavka, agentAdvanceBalance(), Repo, rowQuerier

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "ZayavkaDocumentsPage.jsx"
Cohesion: 0.21
Nodes (15): useSignedUploadUrls(), loadCargo(), load(), documentSections, getFileExtensionLabel(), getFileKind(), isImageFile(), isPdfFile() (+7 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.27
Nodes (12): fileSections, getFileExtensionLabel(), isImageFile(), TrackingDetailPage(), moneyLabel(), addTrackingExtraCost(), deleteTrackingFile(), formatDateTime() (+4 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.15
Nodes (17): TestUploadSignatureDependsOnPathAndExpiry(), isReadOnlyMethod(), TestIsReadOnlyMethod(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestMoneyPairExclusive(), splitAdvanceThenCash(), setupPayFixture() (+9 more)

### Community 48 - "AgentLedgerEntry"
Cohesion: 0.16
Nodes (12): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, WarehouseLedgerEntry, Repo, summarizeAgentLedger(), TestSummarizeAgentLedger(), moneyInput() (+4 more)

### Community 49 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 50 - "ServerModel"
Cohesion: 0.21
Nodes (3): ServerModel, isAllowedTransferFileType(), listTransferFilesByType()

### Community 51 - "trackings"
Cohesion: 0.22
Nodes (9): tracking_cargo_items, trackings, zayavka_statuses, zayavka_statuses_load_rule_active_uidx, tracking_cargo_items_cargo_tracking_idx, trackings_zayavka_warehouse_idx, zayavka_statuses_load_rule_active_uidx, trackings_expected_arrival_idx (+1 more)

### Community 52 - "Order (Zakaz) creation process"
Cohesion: 0.50
Nodes (4): New Tracking form (loading date, truck info, yuan costs, docs, zayavka select), Order (Zakaz) creation process, Order types: finished product, spare parts (raw), equipment, /zayavka/royhat list (supplier, receiver columns)

### Community 53 - "ServerModel"
Cohesion: 0.24
Nodes (4): ServerModel, isAllowedTrackingFileType(), listTrackingFilesByType(), maskTrackingMoney()

### Community 54 - "ServerModel"
Cohesion: 0.22
Nodes (5): ServerModel, isAllowedTruckFileType(), listTruckFilesByType(), parseTripRef(), parseTruckID()

### Community 55 - "frontend/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.38
Nodes (10): EMPTY_DATA, getTransferStatusLabel(), OVERDUE_TYPES, ZayavkaAlertsPage(), ALERT_FILTERS, getEmptyAlertMessage(), getExceptionWarehouseLink(), getOverdueActionLink() (+2 more)

### Community 56 - "agent_ledger_entries"
Cohesion: 0.29
Nodes (7): agents, agents_name_type_active_uidx, agent_ledger_agent_created_idx, agent_ledger_entries, agent_ledger_exception_charge_uidx, agent_ledger_tracking_charge_uidx, agent_ledger_type_created_idx

### Community 57 - "cargo_unit_costs"
Cohesion: 0.27
Nodes (8): cargo_unit_costs, cargo_unit_costs_agent_created_idx, cargo_unit_costs_cargo_created_idx, cargo_unit_costs_tracking_idx, china_truck_settings, agent_ledger_entries_transfer_charge_uidx, cargo_unit_costs_transfer_idx, uzbekistan_truck_settings

### Community 58 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, ServerModel, FromContext(), L()

### Community 59 - ".signUploadURL"
Cohesion: 0.31
Nodes (4): escapeUploadPath(), ServerModel, safeUploadPath(), TestSafeUploadPath()

### Community 60 - "warehouse_transfer_lines"
Cohesion: 0.33
Nodes (8): warehouse_transfer_lines, warehouse_transfer_lines_balance_idx, warehouse_transfer_lines_zayavka_idx, warehouse_transfers, warehouse_transfers_to_status_idx, warehouse_transfer_lines_balance_open_idx, warehouse_transfer_lines_cargo_idx, warehouse_transfer_lines_transfer_idx

### Community 61 - "warehouse_ledger_entries"
Cohesion: 0.33
Nodes (7): cash_movements_warehouse_created_idx, warehouse_ledger_entries, warehouse_ledger_tracking_charge_uidx, warehouse_ledger_transfer_charge_uidx, warehouse_ledger_warehouse_created_idx, warehouse_ledger_tracking_extra_uidx, warehouse_ledger_transfer_extra_uidx

### Community 62 - "frontend — копия/src/utils/utils.test.js"
Cohesion: 0.27
Nodes (9): ZayavkaListPage(), init(), fetchActiveZayavkas(), errorMessages, getErrorMessage(), getSuccessMessage(), successMessages, translateMessage() (+1 more)

### Community 65 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.11
Nodes (28): ToastContext, ToastProvider(), useToast(), UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty() (+20 more)

### Community 66 - "frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.15
Nodes (36): MoneyPairInputs(), canPayClientSource(), ledgerTypeLabel(), MoliyaChiqimDetailPage(), handleClientPay(), handlePay(), handleVoid(), load() (+28 more)

### Community 67 - "frontend — копия/src/contexts/AuthContext.jsx"
Cohesion: 0.15
Nodes (19): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+11 more)

### Community 68 - "Repo"
Cohesion: 0.11
Nodes (19): RateTripRequest, SaveTruckRequest, Truck, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot() (+11 more)

### Community 69 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

### Community 70 - "allocateSettleToReceivers"
Cohesion: 0.29
Nodes (8): TestAllocateSettleToReceiversBySideShare(), allocateAdvanceToUnpaid(), allocateSettleToReceivers(), TestAllocateAdvanceToUnpaid(), TestAllocateSettleToReceivers(), advanceApplyAllocation, unpaidCashSource, unpaidReceiver

### Community 71 - "roundMoney"
Cohesion: 0.09
Nodes (24): maskTransferMoney(), CreateWarehouseTransferRequest, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine, ZayavkaCostBreakdown, ZayavkaReportDetail, ZayavkaReportFilter (+16 more)

### Community 72 - "StartSrv"
Cohesion: 0.20
Nodes (10): main(), StartSrv(), maxUploadSize(), Fatal(), Init(), NewUtils(), TestIssueAndParseToken(), TestParseTokenIgnoresNonStringIdentityClaims() (+2 more)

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

### Community 78 - "formatMoneyWithCny"
Cohesion: 0.20
Nodes (16): Modal(), AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), FinalStatusCell(), ReceiversPage(), createReceiver() (+8 more)

### Community 79 - "loginLimiter"
Cohesion: 0.40
Nodes (3): loginLimiter, newLoginLimiter(), requestTimeout()

### Community 85 - ".UpdateUzbekistanTruckSettings"
Cohesion: 0.40
Nodes (3): UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, Repo

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.19
Nodes (13): downloadCargoTemplate(), findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, findHeaderIndex() (+5 more)

### Community 131 - "summarizeCashMovements"
Cohesion: 0.40
Nodes (6): cashKindAffectsCashIn(), cashKindAffectsCashOut(), receiverPaidKinds(), summarizeCashMovements(), TestReceiverPaidKinds(), TestSummarizeCashMovements()

### Community 132 - "config.go"
Cohesion: 0.29
Nodes (10): applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors(), GPSConfig, JWTConfig (+2 more)

### Community 133 - "New"
Cohesion: 0.40
Nodes (6): md5Hex(), New(), signature(), TestLocationsCachesTokenAndParses(), TestNotConfigured(), TestSignature()

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 138 - "frontend/src/services/api.js"
Cohesion: 0.07
Nodes (43): RFC-3339, StarRating(), STARS, ToastContext, ToastProvider(), useToast(), CommentCell(), FILTER_KEYS (+35 more)

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "Page"
Cohesion: 0.12
Nodes (44): Money2(), ChinaTransitPage(), NotFoundPage(), FILTERS, TrackingListPage(), zayavkaLabel(), ZayavkaListPage(), CostCells() (+36 more)

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 145 - "ChinaTruckSettings"
Cohesion: 0.33
Nodes (4): CargoUnitCost, ChinaTruckSettings, UpdateChinaTruckSettingsRequest, Repo

### Community 149 - ".listPayableClients"
Cohesion: 0.18
Nodes (11): CashPayableClient, applyPayableSideAmounts(), Repo, ledgerFK(), normalizeSettleSide(), receiverSourceOwedSQL(), settlementKindFilter(), settleSideAllowsAgent() (+3 more)

## Knowledge Gaps
- **212 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsPoint`, `ServerModel`, `AddTrackingExtraCostRequest` (+207 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 360 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **60 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `leaflet` connect `frontend/package.json` to `GpsTestPage.jsx`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsPoint` to the rest of the system?**
  _212 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.11209553158705701 - nodes in this community are weakly interconnected._
- **Why does `react-leaflet` connect `frontend/package.json` to `GpsTestPage.jsx`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Should `frontend — копия/src/services/api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08367071524966262 - nodes in this community are weakly interconnected._
- **Why does `Utils` connect `Utils` to `m_zayavka.go`, `StartSrv`, `ServerModel`, `Store`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `github.com/gin-gonic/gin.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.07342995169082125 - nodes in this community are weakly interconnected._