# Graph Report - FLC  (2026-11-18)

## Corpus Check
- 388 files · ~195,193 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 8, (none) 7, .work 1)

## Summary
- 2428 nodes · 9216 edges · 157 communities (95 shown, 62 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 204 edges (avg confidence: 0.85)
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
- WarehouseBalanceItemDetail
- fetchWarehouses
- Repo
- frontend — копия/src/App.jsx
- frontend — копия/src/pages/MoliyaChiqimPage.jsx
- frontend/src/utils/moliya.js
- Button
- frontend/package.json
- agentAdvanceBalance
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- Repo
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- ref_react
- frontend/src/pages/TrackingDetailPage.jsx
- Skeleton
- index.js
- FLC deployment and operations
- Store
- database/sql.Tx
- Info
- Repo
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- Client
- frontend — копия/src/utils/money.js
- frontend — копия/src/pages/TrackingCreatePage.jsx
- frontend — копия/src/pages/MoliyaKirimPage.jsx
- frontend — копия/package.json
- StartSrv
- frontend — копия/src/utils/moliya.js
- TruckReportPage.jsx
- dispatchWarehouseChiqimLineTx
- Repo
- ServerModel
- frontend — копия/src/pages/TrackingDetailPage.jsx
- users
- cash_movements
- testing.T
- CashPayableDetailResponse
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
- frontend/src/services/api.js
- CLAUDE.md
- #root mount + /src/main.jsx module
- frontend — копия/src/pages/WarehouseExceptionsPage.jsx
- frontend — копия/src/pages/MoliyaOmborDetailPage.jsx
- frontend — копия/src/contexts/AuthContext.jsx
- Repo
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- frontend/src/contexts/AuthContext.jsx
- roundMoney
- frontend/src/pages/TrackingListPage.jsx
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- formatMoneyWithCny
- frontend/src/components/LongTextAssist.jsx
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- dependencies
- frontend/src/utils/zayavkaExcel.js
- ToastProvider
- config.go
- GinMiddleware
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- ZayavkaDocumentsPage.jsx
- ref_vitest
- frontend/src/utils/permissionGroups.js
- Page
- React + Vite
- devDependencies
- frontend — копия/src/pages/TrackingListPage.jsx
- allocateSettleToReceivers
- scripts
- buildSegments
- .UpdateUzbekistanTruckSettings
- frontend — копия/src/pages/ChinaTransitPage.jsx
- ServerModel
- ServerModel
- ServerModel
- .UzbekistanTruckSettingsGet
- HomePage
- frontend/src/pages/NotFoundPage.jsx

## God Nodes (most connected - your core abstractions)
1. `Card()` - 100 edges
2. `Page()` - 87 edges
3. `PageHeader()` - 86 edges
4. `Skeleton()` - 83 edges
5. `EmptyState()` - 80 edges
6. `Button()` - 78 edges
7. `Field()` - 68 edges
8. `roundMoney()` - 55 edges
9. `App()` - 52 edges
10. `formatDateTime()` - 52 edges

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

## Communities (157 total, 62 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.10
Nodes (46): gpsPoint, maskCostSummary(), Init(), TruckTrip, TruckTripFilter, TruckTripSummary, CreateWarehouseTransferRequest, CargoCostSummary (+38 more)

### Community 1 - "GpsTestPage.jsx"
Cohesion: 0.20
Nodes (14): BASE_LAYERS, DEFAULT_CENTER, FitBounds(), GpsTestPage(), labelIcon(), markerIcon, readSavedLayer(), RememberLayer() (+6 more)

### Community 2 - "frontend — копия/src/services/api.js"
Cohesion: 0.08
Nodes (33): MeasurementUnitsPage(), init(), RegionsPage(), init(), UserDetailPage(), loadData(), UsersPage(), init() (+25 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.08
Nodes (6): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.05
Nodes (18): Permission, User, Agent, MeasurementUnit, Region, Warehouse, WarehouseCargoItem, WarehouseChiqimHistoryItem (+10 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.08
Nodes (44): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+36 more)

### Community 6 - "WarehouseBalanceItemDetail"
Cohesion: 0.11
Nodes (18): maskBalanceItemMoney(), maskBalanceItemsMoney(), CargoUnitCost, ChinaTruckSettings, UpdateChinaTruckSettingsRequest, WarehouseException, ZayavkaAlertOverdueItem, ZayavkaAlertsResponse (+10 more)

### Community 7 - "fetchWarehouses"
Cohesion: 0.11
Nodes (26): ToastContext, ToastProvider(), useToast(), loadWarehouses(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT (+18 more)

### Community 8 - "Repo"
Cohesion: 0.07
Nodes (25): loginAttempt, maskTrackingCargoMoney(), GpsTrackPoint, CreateTrackingRequest, Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer (+17 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.07
Nodes (44): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+36 more)

### Community 10 - "frontend — копия/src/pages/MoliyaChiqimPage.jsx"
Cohesion: 0.13
Nodes (26): MoliyaMovementsTable(), MoliyaSummary(), AGENT_SOURCE_SETTLE_KINDS, emptySummary, MoliyaChiqimPage(), handleVoid(), load(), loadPayable() (+18 more)

### Community 11 - "frontend/src/utils/moliya.js"
Cohesion: 0.06
Nodes (89): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+81 more)

### Community 12 - "Button"
Cohesion: 0.12
Nodes (34): ConfirmDialog(), KirimAcceptDialog(), QTY_FIELDS, EMPTY, TruckFormDialog(), extensionLabel(), fileName(), isImagePath() (+26 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.12
Nodes (15): axios, exceljs, oxlint, react, react-dom, react-router-dom, @types/react, @types/react-dom (+7 more)

### Community 14 - "agentAdvanceBalance"
Cohesion: 0.33
Nodes (4): agentAdvanceBalance(), Repo, trackingReceivedTx(), rowQuerier

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.13
Nodes (34): CargoItemsEditor(), SuppliersPage(), init(), initialForm, ZayavkaCreatePage(), loadLookups(), LOCATION_ORDER, WarehouseQty() (+26 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.15
Nodes (31): CargoItemsEditor(), loadCargo(), initialForm, ZayavkaCreatePage(), loadLookups(), LOCATION_COLORS, LOCATION_ORDER, ZayavkaDetailPage() (+23 more)

### Community 17 - "Repo"
Cohesion: 0.28
Nodes (3): Receiver, Supplier, Repo

### Community 18 - "ServerModel"
Cohesion: 0.13
Nodes (7): defaultChiqimKinds(), defaultKirimKinds(), defaultOmborKinds(), ServerModel, parseCashFilter(), respondCashCreated(), CashMovementFilter

### Community 19 - "Backend checks job (go test, vet)"
Cohesion: 0.40
Nodes (6): Backend checks job (go test, vet), CI Workflow, FLC_TEST_DATABASE_DSN, Frontend checks job (npm ci, lint, test, build), Migration integration test (internal/migrations), Postgres 16 test service (flc_test)

### Community 20 - "zayavkas"
Cohesion: 0.16
Nodes (18): zayavkas, measurement_units, zayavka_cargo_items, zayavka_vehicle_documents, warehouses, warehouse_kirim_items, warehouse_balance_items, warehouse_exceptions (+10 more)

### Community 21 - "ref_react"
Cohesion: 0.09
Nodes (48): InlineCreateCard(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), LoginPage(), MeasurementUnitsPage(), init() (+40 more)

### Community 22 - "frontend/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.10
Nodes (52): AdvanceUsageNote(), useSignedUploadUrls(), ledgerTypeLabel(), MoliyaChiqimDetailPage(), handleVoid(), load(), loadCargoRows(), MoliyaOmborDetailPage() (+44 more)

### Community 23 - "Skeleton"
Cohesion: 0.11
Nodes (48): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSource() (+40 more)

### Community 24 - "index.js"
Cohesion: 0.08
Nodes (54): buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), LoadCargoTable(), fx(), LoadSummaryStrip(), CapacityRow() (+46 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "Store"
Cohesion: 0.14
Nodes (15): main(), main(), Connect(), Debug(), Error(), Fatal(), TestFreshDatabaseMigrations(), Run() (+7 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.09
Nodes (21): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, lockAgentTx(), ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx() (+13 more)

### Community 28 - "Info"
Cohesion: 0.16
Nodes (5): ServerModel, ServerModel, isPasswordTooShort(), Info(), Warn()

### Community 29 - "Repo"
Cohesion: 0.09
Nodes (29): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableClient, CashPayableItem, CashPayableResponse, CashReceiverParty, PartyAdvanceBalance (+21 more)

### Community 30 - "Repo"
Cohesion: 0.16
Nodes (9): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaVehicleDocument, ensurePartnerID(), Repo, parseCargoReadyAt(), resolveZayavkaVolumeM3() (+1 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.23
Nodes (11): Logo(), MenuColumns(), MenuItem(), Navbar(), loadAlerts(), isSectionActive(), NAV_SECTIONS, currentTheme() (+3 more)

### Community 33 - "Client"
Cohesion: 0.23
Nodes (5): Client, isTokenError(), Device, envelope, Location

### Community 34 - "frontend — копия/src/utils/money.js"
Cohesion: 0.11
Nodes (33): BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime(), MetaCell(), TRANSFER_STATUS_LABELS (+25 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.08
Nodes (39): ConfirmDialog(), HarajatlarCard(), LoadSummaryStrip(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage() (+31 more)

### Community 36 - "frontend — копия/src/pages/MoliyaKirimPage.jsx"
Cohesion: 0.14
Nodes (30): canPayClientRow(), clientPayLimit(), openClientPay(), openPay(), emptySummary, MoliyaKirimPage(), applyReceiverUnpaid(), handleCreate() (+22 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "StartSrv"
Cohesion: 0.13
Nodes (12): loginLimiter, StartSrv(), maxUploadSize(), newLoginLimiter(), requestTimeout(), ParsedToken, fmtAny(), Utils (+4 more)

### Community 39 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.16
Nodes (22): AccountCard(), AdvanceUsageNote(), ReceiverAccountPanel(), FinalStatusCell(), ReceiversPage(), init(), deleteReceiver(), advanceUsage() (+14 more)

### Community 40 - "TruckReportPage.jsx"
Cohesion: 0.22
Nodes (13): RFC-3339, StarRating(), STARS, CommentCell(), FILTER_KEYS, RATED_OPTIONS, toDateInput(), tripHref() (+5 more)

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "Repo"
Cohesion: 0.33
Nodes (3): CreateZayavkaStatusRequest, ZayavkaStatus, Repo

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.14
Nodes (28): Modal(), useSignedUploadUrls(), canPayClientSource(), fileSections, getFileExtensionLabel(), isImageFile(), TrackingDetailPage(), load() (+20 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.17
Nodes (15): TestUploadSignatureDependsOnPathAndExpiry(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestMoneyPairExclusive(), setupPayFixture(), TestAgentAdvanceGrantAndPay(), TestAgentAdvanceNeverNegative(), TestReceiverPayIntegration() (+7 more)

### Community 48 - "CashPayableDetailResponse"
Cohesion: 0.11
Nodes (16): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, CashPayableDetailResponse, CashPayableZayavka, WarehouseLedgerEntry, Repo, summarizeAgentLedger() (+8 more)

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

### Community 62 - "frontend/src/services/api.js"
Cohesion: 0.10
Nodes (24): ToastContext, KirimCreatePage(), loadCargo(), loadWarehouses(), UserDetailPage(), loadData(), addWarehouseTransferExtraCost(), addWarehouseTransferFuraCost() (+16 more)

### Community 65 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.11
Nodes (31): BalansPage(), loadBalance(), STATUS_LABELS, loadBalance(), downloadCsv(), WarehouseExceptionsPage(), load(), BALANCE_STATUS_LABELS (+23 more)

### Community 66 - "frontend — копия/src/pages/MoliyaOmborDetailPage.jsx"
Cohesion: 0.19
Nodes (26): MoneyPairInputs(), ledgerTypeLabel(), MoliyaChiqimDetailPage(), handleClientPay(), handlePay(), handleVoid(), load(), loadCargoRows() (+18 more)

### Community 67 - "frontend — копия/src/contexts/AuthContext.jsx"
Cohesion: 0.15
Nodes (19): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+11 more)

### Community 68 - "Repo"
Cohesion: 0.11
Nodes (18): RateTripRequest, SaveTruckRequest, Truck, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot() (+10 more)

### Community 69 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

### Community 70 - "frontend/src/contexts/AuthContext.jsx"
Cohesion: 0.22
Nodes (10): AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser(), AdminRoute(), ProtectedRoute(), fetchProfile() (+2 more)

### Community 71 - "roundMoney"
Cohesion: 0.12
Nodes (24): ZayavkaCostBreakdown, ZayavkaReportDetail, ZayavkaReportFilter, applyPayableSideAmounts(), clampSettle(), exclusiveCurrencyAmounts(), ledgerBudget(), normalizeSettleSide() (+16 more)

### Community 72 - "frontend/src/pages/TrackingListPage.jsx"
Cohesion: 0.20
Nodes (14): ChinaTransitPage(), FILTERS, TrackingListPage(), zayavkaLabel(), fetchInTransitWarehouseTransfers(), fetchTrackings(), Segmented(), ARRIVAL_TONE (+6 more)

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
Cohesion: 0.30
Nodes (12): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), moneyLabel(), fetchAgentReport(), formatCnyAmount(), formatMoneyWithCny() (+4 more)

### Community 79 - "frontend/src/components/LongTextAssist.jsx"
Cohesion: 0.42
Nodes (7): AppLayout(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

### Community 85 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.20
Nodes (12): findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, findHeaderIndex(), findUnitId() (+4 more)

### Community 131 - "ToastProvider"
Cohesion: 0.67
Nodes (3): ToastProvider(), createSafeId(), isSecureContext()

### Community 132 - "config.go"
Cohesion: 0.29
Nodes (10): applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors(), GPSConfig, JWTConfig (+2 more)

### Community 133 - "GinMiddleware"
Cohesion: 0.40
Nodes (5): extractResponseError(), GinMiddleware(), isReadOnlyMethod(), TestExtractResponseError(), TestIsReadOnlyMethod()

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 137 - "ZayavkaDocumentsPage.jsx"
Cohesion: 0.25
Nodes (13): loadCargo(), load(), documentSections, getFileExtensionLabel(), getFileKind(), isImageFile(), isPdfFile(), ZayavkaDocumentsPage() (+5 more)

### Community 138 - "ref_vitest"
Cohesion: 0.18
Nodes (13): HScrollList(), allocateAmountByCW(), buildPricedCargoLines(), computeChargeableShares(), scaleCargoLoad(), summarizeLoad(), getVirtualRange(), ALERT_FILTERS (+5 more)

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "Page"
Cohesion: 0.15
Nodes (26): Money2(), ChinaTruckSettingsPage(), load(), UsdCurrencyPage(), load(), CostCells(), formatNumber(), lineHref() (+18 more)

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 143 - "devDependencies"
Cohesion: 0.29
Nodes (7): devDependencies, oxlint, @types/react, @types/react-dom, vite, @vitejs/plugin-react, vitest

### Community 144 - "frontend — копия/src/pages/TrackingListPage.jsx"
Cohesion: 0.29
Nodes (9): FILTERS, TrackingListPage(), init(), zayavkaLabel(), fetchTrackings(), getArrivalStatus(), parseDay(), now (+1 more)

### Community 145 - "allocateSettleToReceivers"
Cohesion: 0.29
Nodes (8): TestAllocateSettleToReceiversBySideShare(), allocateAdvanceToUnpaid(), allocateSettleToReceivers(), TestAllocateAdvanceToUnpaid(), TestAllocateSettleToReceivers(), advanceApplyAllocation, unpaidCashSource, unpaidReceiver

### Community 146 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, test

### Community 148 - "buildSegments"
Cohesion: 0.80
Nodes (4): buildSegments(), formatDistance(), formatDuration(), haversineMeters()

### Community 149 - ".UpdateUzbekistanTruckSettings"
Cohesion: 0.40
Nodes (3): UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, Repo

### Community 150 - "frontend — копия/src/pages/ChinaTransitPage.jsx"
Cohesion: 0.70
Nodes (4): ChinaTransitPage(), load(), statusLabel(), fetchInTransitWarehouseTransfers()

## Knowledge Gaps
- **212 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsPoint`, `ServerModel`, `AddTrackingExtraCostRequest` (+207 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 349 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **62 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `parseTripRef()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsPoint` to the rest of the system?**
  _212 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.0996316758747698 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `devDependencies` to `frontend/package.json`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `frontend — копия/src/services/api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07729468599033816 - nodes in this community are weakly interconnected._
- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `github.com/gin-gonic/gin.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.08292682926829269 - nodes in this community are weakly interconnected._