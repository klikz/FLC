# Graph Report - FLC  (2026-11-26)

## Corpus Check
- 391 files · ~197,478 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: .css 9, (none) 7, .work 1)

## Summary
- 2463 nodes · 9432 edges · 150 communities (90 shown, 60 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 205 edges (avg confidence: 0.85)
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
- roundMoney
- frontend — копия/src/App.jsx
- frontend — копия/src/utils/moliya.js
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- ref_react
- frontend/package.json
- frontend — копия/src/utils/money.js
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- WarehouseException
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- frontend/src/services/api.js
- frontend — копия/src/pages/AgentsPage.jsx
- Page
- index.js
- FLC deployment and operations
- Store
- database/sql.Tx
- Info
- CashPayableDetailResponse
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- Client
- frontend/src/pages/IchkiKirimPage.jsx
- frontend — копия/src/pages/TrackingCreatePage.jsx
- frontend — копия/src/pages/MoliyaKirimPage.jsx
- frontend — копия/package.json
- StartSrv
- frontend — копия/src/components/moliya/MoliyaShared.jsx
- frontend — копия/src/utils/utils.test.js
- dispatchWarehouseChiqimLineTx
- frontend/src/utils/money.js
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
- New
- agent_ledger_entries
- cargo_unit_costs
- ServerModel
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- time.Time
- CLAUDE.md
- #root mount + /src/main.jsx module
- frontend — копия/src/pages/WarehouseExceptionsPage.jsx
- frontend — копия/src/pages/MoliyaOmborDetailPage.jsx
- frontend — копия/src/contexts/AuthContext.jsx
- Repo
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- allocateSettleToReceivers
- ZayavkaCostBreakdown
- ServerModel
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- formatMoneyWithCny
- frontend — копия/src/pages/ChinaTransitPage.jsx
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- dependencies
- frontend/src/utils/zayavkaExcel.js
- ServerModel
- config.go
- GinMiddleware
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- ServerModel
- frontend/src/pages/ZayavkaAlertsPage.jsx
- frontend/src/utils/permissionGroups.js
- Card
- React + Vite
- devDependencies
- .Dashboard
- ChinaTruckSettings
- scripts
- buildSegments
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
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `TestResolveCashKindMutual()` --calls--> `resolveCashKind()`  [INFERRED]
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

## Communities (150 total, 60 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.11
Nodes (38): gpsPoint, maskCostSummary(), TruckTrip, TruckTripFilter, TruckTripSummary, CreateWarehouseTransferRequest, CargoCostSummary, ZayavkaReportResponse (+30 more)

### Community 1 - "GpsTestPage.jsx"
Cohesion: 0.20
Nodes (14): BASE_LAYERS, DEFAULT_CENTER, FitBounds(), GpsTestPage(), labelIcon(), markerIcon, readSavedLayer(), RememberLayer() (+6 more)

### Community 2 - "frontend — копия/src/services/api.js"
Cohesion: 0.09
Nodes (29): MeasurementUnitsPage(), init(), UserDetailPage(), loadData(), UsersPage(), init(), YurTypesPage(), init() (+21 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.08
Nodes (7): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.05
Nodes (19): Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User, UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, MeasurementUnit, Receiver (+11 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.06
Nodes (63): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+55 more)

### Community 6 - "Repo"
Cohesion: 0.09
Nodes (15): maskBalanceItemMoney(), maskBalanceItemsMoney(), Agent, Warehouse, WarehouseBalanceItem, WarehouseBalanceItemDetail, WarehouseCargoItem, WarehouseChiqimHistoryItem (+7 more)

### Community 7 - "fetchWarehouses"
Cohesion: 0.12
Nodes (24): ToastContext, ToastProvider(), useToast(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT, formatDateTime() (+16 more)

### Community 8 - "roundMoney"
Cohesion: 0.07
Nodes (31): maskTrackingCargoMoney(), CreateTrackingRequest, Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine (+23 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.07
Nodes (44): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+36 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.11
Nodes (37): MoliyaSummary(), AGENT_SOURCE_SETTLE_KINDS, emptySummary, MoliyaChiqimPage(), handleVoid(), load(), loadPayable(), refreshPayable() (+29 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (124): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+116 more)

### Community 12 - "ref_react"
Cohesion: 0.11
Nodes (30): ConfirmDialog(), EMPTY, TruckFormDialog(), extensionLabel(), fileName(), isImagePath(), isPdfPath(), UploadedFilesCard() (+22 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.12
Nodes (15): axios, exceljs, oxlint, react, react-dom, react-router-dom, @types/react, @types/react-dom (+7 more)

### Community 14 - "frontend — копия/src/utils/money.js"
Cohesion: 0.16
Nodes (23): ChinaTruckSettingsPage(), load(), IchkiKirimPage(), loadWarehouses(), KirimZayavkaDetailPage(), UsdCurrencyPage(), load(), acceptWarehouseKirim() (+15 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.14
Nodes (33): CargoItemsEditor(), RegionsPage(), init(), SuppliersPage(), init(), initialForm, ZayavkaCreatePage(), loadLookups() (+25 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.15
Nodes (32): CargoItemsEditor(), initialForm, ZayavkaCreatePage(), loadLookups(), LOCATION_COLORS, LOCATION_ORDER, WarehouseQty(), ZayavkaDetailPage() (+24 more)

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

### Community 21 - "frontend/src/services/api.js"
Cohesion: 0.09
Nodes (54): InlineCreateCard(), useToast(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), MeasurementUnitsPage(), init() (+46 more)

### Community 22 - "frontend — копия/src/pages/AgentsPage.jsx"
Cohesion: 0.23
Nodes (12): AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), load(), UzbekistanTruckSettingsPage(), load(), createAgent() (+4 more)

### Community 23 - "Page"
Cohesion: 0.09
Nodes (57): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSource() (+49 more)

### Community 24 - "index.js"
Cohesion: 0.07
Nodes (61): buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), LoadCargoTable(), fx(), LoadSummaryStrip(), CapacityRow() (+53 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "Store"
Cohesion: 0.16
Nodes (13): main(), main(), Connect(), Init(), TestFreshDatabaseMigrations(), Run(), All(), Apply() (+5 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.10
Nodes (21): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, lockAgentTx(), ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx() (+13 more)

### Community 28 - "Info"
Cohesion: 0.17
Nodes (4): ServerModel, ServerModel, isPasswordTooShort(), Info()

### Community 29 - "CashPayableDetailResponse"
Cohesion: 0.07
Nodes (34): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableDetailResponse, CashPayableItem, CashPayableResponse, CashPayableZayavka, CashReceiverParty (+26 more)

### Community 30 - "Repo"
Cohesion: 0.14
Nodes (11): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, parseCargoReadyAt() (+3 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.07
Nodes (35): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+27 more)

### Community 33 - "Client"
Cohesion: 0.23
Nodes (5): Client, isTokenError(), Device, envelope, Location

### Community 34 - "frontend/src/pages/IchkiKirimPage.jsx"
Cohesion: 0.27
Nodes (13): KirimAcceptDialog(), QTY_FIELDS, IchkiKirimPage(), KirimZayavkaDetailPage(), acceptWarehouseKirim(), acceptWarehouseTransferKirim(), fetchPendingWarehouseTransfers(), fetchWarehouseZayavkaKirim() (+5 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.08
Nodes (40): ConfirmDialog(), HarajatlarCard(), LoadSummaryStrip(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), FileDropZone(), getFileExtensionLabel() (+32 more)

### Community 36 - "frontend — копия/src/pages/MoliyaKirimPage.jsx"
Cohesion: 0.14
Nodes (31): canPayClientRow(), clientPayLimit(), openClientPay(), openPay(), emptySummary, MoliyaKirimPage(), applyReceiverUnpaid(), handleCreate() (+23 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "StartSrv"
Cohesion: 0.13
Nodes (12): loginLimiter, StartSrv(), maxUploadSize(), newLoginLimiter(), requestTimeout(), ParsedToken, fmtAny(), Utils (+4 more)

### Community 39 - "frontend — копия/src/components/moliya/MoliyaShared.jsx"
Cohesion: 0.20
Nodes (14): AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), ReceiverAccountPanel(), FinalStatusCell(), ReceiversPage(), init(), deleteReceiver() (+6 more)

### Community 40 - "frontend — копия/src/utils/utils.test.js"
Cohesion: 0.24
Nodes (10): ZayavkaListPage(), init(), fetchActiveZayavkas(), errorMessages, getErrorMessage(), getSuccessMessage(), successMessages, translateMessage() (+2 more)

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "frontend/src/utils/money.js"
Cohesion: 0.29
Nodes (11): ChinaTruckSettingsPage(), load(), UsdCurrencyPage(), load(), fetchChinaTruckSettings(), updateChinaTruckSettings(), formatCny(), formatCnyApprox() (+3 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.14
Nodes (26): Modal(), useSignedUploadUrls(), canPayClientSource(), fileSections, getFileExtensionLabel(), isImageFile(), TrackingDetailPage(), load() (+18 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.15
Nodes (17): TestUploadSignatureDependsOnPathAndExpiry(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestMoneyPairExclusive(), splitAdvanceThenCash(), setupPayFixture(), TestAgentAdvanceGrantAndPay(), TestAgentAdvanceNeverNegative() (+9 more)

### Community 48 - "AgentLedgerEntry"
Cohesion: 0.16
Nodes (12): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, WarehouseLedgerEntry, Repo, summarizeAgentLedger(), TestSummarizeAgentLedger(), moneyInput() (+4 more)

### Community 49 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 50 - "ServerModel"
Cohesion: 0.19
Nodes (4): ServerModel, isAllowedTransferFileType(), listTransferFilesByType(), maskTransferMoney()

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

### Community 55 - "New"
Cohesion: 0.40
Nodes (6): md5Hex(), New(), signature(), TestLocationsCachesTokenAndParses(), TestNotConfigured(), TestSignature()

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

### Community 62 - "time.Time"
Cohesion: 0.25
Nodes (5): loginAttempt, GpsTrackPoint, Repo, parseExpectedArrivalDate(), TestParseExpectedArrivalDate()

### Community 65 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.10
Nodes (36): BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime(), MetaCell(), TRANSFER_STATUS_LABELS (+28 more)

### Community 66 - "frontend — копия/src/pages/MoliyaOmborDetailPage.jsx"
Cohesion: 0.19
Nodes (26): MoneyPairInputs(), ledgerTypeLabel(), MoliyaChiqimDetailPage(), handleClientPay(), handlePay(), handleVoid(), load(), loadCargoRows() (+18 more)

### Community 67 - "frontend — копия/src/contexts/AuthContext.jsx"
Cohesion: 0.13
Nodes (22): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+14 more)

### Community 68 - "Repo"
Cohesion: 0.11
Nodes (18): RateTripRequest, SaveTruckRequest, Truck, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot() (+10 more)

### Community 69 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.45
Nodes (9): getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), ALERT_FILTERS, getEmptyAlertMessage(), getExceptionWarehouseLink(), getOverdueActionLink(), shouldShowExceptionsSection() (+1 more)

### Community 70 - "allocateSettleToReceivers"
Cohesion: 0.29
Nodes (8): TestAllocateSettleToReceiversBySideShare(), allocateAdvanceToUnpaid(), allocateSettleToReceivers(), TestAllocateAdvanceToUnpaid(), TestAllocateSettleToReceivers(), advanceApplyAllocation, unpaidCashSource, unpaidReceiver

### Community 71 - "ZayavkaCostBreakdown"
Cohesion: 0.24
Nodes (8): ZayavkaCostBreakdown, ZayavkaReportDetail, ZayavkaReportFilter, Repo, roundBreakdown(), splitCostComponents(), ZayavkaReportCostLine, ZayavkaReportPosition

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
Cohesion: 0.34
Nodes (11): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), fetchAgentReport(), formatCnyAmount(), formatMoneyWithCny(), formatUsdAmount() (+3 more)

### Community 79 - "frontend — копия/src/pages/ChinaTransitPage.jsx"
Cohesion: 0.70
Nodes (4): ChinaTransitPage(), load(), statusLabel(), fetchInTransitWarehouseTransfers()

### Community 85 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.19
Nodes (13): findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, downloadCargoTemplate(), findHeaderIndex() (+5 more)

### Community 132 - "config.go"
Cohesion: 0.29
Nodes (10): applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors(), GPSConfig, JWTConfig (+2 more)

### Community 133 - "GinMiddleware"
Cohesion: 0.22
Nodes (9): Debug(), Error(), extractResponseError(), Fatal(), GinMiddleware(), isReadOnlyMethod(), TestExtractResponseError(), TestIsReadOnlyMethod() (+1 more)

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 138 - "frontend/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.38
Nodes (10): EMPTY_DATA, getTransferStatusLabel(), OVERDUE_TYPES, ZayavkaAlertsPage(), ALERT_FILTERS, getEmptyAlertMessage(), getExceptionWarehouseLink(), getOverdueActionLink() (+2 more)

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "Card"
Cohesion: 0.08
Nodes (55): RFC-3339, Money2(), StarRating(), STARS, AlertsCard(), FinanceCard(), HomePage(), money() (+47 more)

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 143 - "devDependencies"
Cohesion: 0.29
Nodes (7): devDependencies, oxlint, @types/react, @types/react-dom, vite, @vitejs/plugin-react, vitest

### Community 145 - "ChinaTruckSettings"
Cohesion: 0.33
Nodes (4): CargoUnitCost, ChinaTruckSettings, UpdateChinaTruckSettingsRequest, Repo

### Community 146 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, test

### Community 148 - "buildSegments"
Cohesion: 0.80
Nodes (4): buildSegments(), formatDistance(), formatDuration(), haversineMeters()

### Community 149 - ".listPayableClients"
Cohesion: 0.15
Nodes (13): CashPayableClient, applyPayableSideAmounts(), computeReceiverPosition(), Repo, normalizeSettleSide(), settlementKindFilter(), settleSideAllowsAgent(), settleSideAllowsWarehouse() (+5 more)

## Knowledge Gaps
- **212 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsPoint`, `ServerModel`, `AddTrackingExtraCostRequest` (+207 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 349 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **60 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `leaflet` connect `GpsTestPage.jsx` to `frontend/package.json`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsPoint` to the rest of the system?**
  _212 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.11084415584415584 - nodes in this community are weakly interconnected._
- **Why does `react-leaflet` connect `GpsTestPage.jsx` to `frontend/package.json`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `frontend — копия/src/services/api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08658536585365853 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `dependencies` to `frontend/package.json`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Should `github.com/gin-gonic/gin.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.08048780487804878 - nodes in this community are weakly interconnected._