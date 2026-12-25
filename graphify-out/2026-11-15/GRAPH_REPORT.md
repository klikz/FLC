# Graph Report - FLC  (2026-11-07)

## Corpus Check
- 386 files · ~192,190 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 8, (none) 7, .work 1)

## Summary
- 2422 nodes · 9122 edges · 156 communities (95 shown, 61 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 197 edges (avg confidence: 0.85)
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
- frontend — копия/src/pages/ChiqimCreatePage.jsx
- roundMoney
- frontend — копия/src/App.jsx
- frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx
- frontend/src/pages/TrackingDetailPage.jsx
- frontend/src/services/api.js
- frontend/package.json
- formatMoneyWithCny
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- .listPayableClients
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- ref_react
- frontend/src/pages/IchkiKirimPage.jsx
- frontend/src/pages/WarehouseExceptionsPage.jsx
- frontend/src/pages/TrackingCreatePage.jsx
- FLC deployment and operations
- Store
- database/sql.Tx
- Info
- Repo
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- Client
- frontend — копия/src/pages/TrackingCreatePage.jsx
- frontend — копия/src/utils/money.js
- frontend — копия/src/pages/UserDetailPage.jsx
- frontend — копия/package.json
- frontend — копия/src/utils/moliya.js
- ServerModel
- ref_react_router_dom
- dispatchWarehouseChiqimLineTx
- Plate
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
- StartSrv
- agent_ledger_entries
- cargo_unit_costs
- ServerModel
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- frontend — копия/src/pages/MoliyaOmborPage.jsx
- CLAUDE.md
- #root mount + /src/main.jsx module
- fetchWarehouses
- frontend — копия/src/components/moliya/MoliyaShared.jsx
- frontend — копия/src/pages/MoliyaKirimPage.jsx
- Repo
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- frontend/src/contexts/AuthContext.jsx
- ZayavkaCostBreakdown
- ChinaTruckSettings
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- .AcceptWarehouseKirim
- frontend/src/components/LongTextAssist.jsx
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- dependencies
- frontend/src/utils/zayavkaExcel.js
- frontend/src/contexts/ToastContext.jsx
- config.go
- Utils
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- GinMiddleware
- frontend/src/utils/zayavkaAlerts.js
- frontend/src/utils/permissionGroups.js
- frontend/src/utils/money.js
- React + Vite
- devDependencies
- frontend/src/utils/cargoPricing.js
- ServerModel
- ServerModel
- frontend — копия/src/components/LongTextAssist.jsx
- .UpdateUzbekistanTruckSettings
- scripts
- ref_vitest
- buildSegments
- frontend — копия/src/pages/ZayavkaListPage.jsx
- moneyPair
- splitAdvanceThenCash

## God Nodes (most connected - your core abstractions)
1. `Card()` - 100 edges
2. `Page()` - 87 edges
3. `PageHeader()` - 86 edges
4. `Skeleton()` - 83 edges
5. `EmptyState()` - 80 edges
6. `Button()` - 78 edges
7. `Field()` - 68 edges
8. `roundMoney()` - 54 edges
9. `App()` - 52 edges
10. `formatDateTime()` - 52 edges

## Surprising Connections (you probably didn't know these)
- `StartSrv()` --calls--> `requestTimeout()`  [INFERRED]
  backend/internal/api/api.go → backend/internal/api/security_middleware.go
- `TestLoad()` --calls--> `Load()`  [INFERRED]
  backend/internal/config/config_test.go → backend/internal/config/config.go
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `TestResolveCashKindMutual()` --calls--> `resolveCashKind()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `summarizeCashMovements()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash.go → backend/internal/store/r_money.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (156 total, 61 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.09
Nodes (54): gpsPoint, maskCostSummary(), CreateTrackingRequest, TruckTrip, TruckTripFilter, TruckTripSummary, CreateWarehouseTransferRequest, CargoCostSummary (+46 more)

### Community 1 - "GpsTestPage.jsx"
Cohesion: 0.20
Nodes (14): BASE_LAYERS, DEFAULT_CENTER, FitBounds(), GpsTestPage(), labelIcon(), markerIcon, readSavedLayer(), RememberLayer() (+6 more)

### Community 2 - "frontend — копия/src/services/api.js"
Cohesion: 0.08
Nodes (32): useSignedUploadUrls(), ChinaTransitPage(), load(), statusLabel(), loadCargo(), FILTERS, TrackingListPage(), init() (+24 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.08
Nodes (7): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.06
Nodes (16): Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User, MeasurementUnit, Receiver, Region, Supplier (+8 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.07
Nodes (46): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+38 more)

### Community 6 - "Repo"
Cohesion: 0.08
Nodes (18): maskBalanceItemMoney(), maskBalanceItemsMoney(), WarehouseException, ZayavkaAlertOverdueItem, ZayavkaAlertsResponse, Warehouse, WarehouseBalanceItem, WarehouseBalanceItemDetail (+10 more)

### Community 7 - "frontend — копия/src/pages/ChiqimCreatePage.jsx"
Cohesion: 0.21
Nodes (14): ToastContext, ToastProvider(), useToast(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT, formatDateTime() (+6 more)

### Community 8 - "roundMoney"
Cohesion: 0.08
Nodes (26): maskTrackingCargoMoney(), Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine, clampSettle() (+18 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.07
Nodes (43): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+35 more)

### Community 10 - "frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.15
Nodes (38): MoneyPairInputs(), canPayClientSource(), ledgerTypeLabel(), MoliyaChiqimDetailPage(), canPayClientRow(), clientPayLimit(), handleClientPay(), handlePay() (+30 more)

### Community 11 - "frontend/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.05
Nodes (127): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+119 more)

### Community 12 - "frontend/src/services/api.js"
Cohesion: 0.08
Nodes (42): RFC-3339, StarRating(), STARS, EMPTY, TruckFormDialog(), ratingMeta(), TruckPicker(), extensionLabel() (+34 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.12
Nodes (15): axios, exceljs, oxlint, react, react-dom, react-router-dom, @types/react, @types/react-dom (+7 more)

### Community 14 - "formatMoneyWithCny"
Cohesion: 0.20
Nodes (15): Modal(), AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), moneyLabel(), fetchAgentReport(), formatCnyAmount() (+7 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.09
Nodes (44): CargoItemsEditor(), MeasurementUnitsPage(), init(), RegionsPage(), init(), SuppliersPage(), init(), YurTypesPage() (+36 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.08
Nodes (59): CargoItemsEditor(), ConfirmDialog(), useToast(), availableOf(), ChiqimCreatePage(), EMPTY_TRANSPORT, init(), init() (+51 more)

### Community 17 - ".listPayableClients"
Cohesion: 0.21
Nodes (9): CashPayableClient, applyPayableSideAmounts(), Repo, normalizeSettleSide(), settlementKindFilter(), settleSideAllowsAgent(), settleSideAllowsWarehouse(), splitSourceShare() (+1 more)

### Community 18 - "ServerModel"
Cohesion: 0.12
Nodes (6): defaultChiqimKinds(), defaultKirimKinds(), defaultOmborKinds(), ServerModel, parseCashFilter(), respondCashCreated()

### Community 19 - "Backend checks job (go test, vet)"
Cohesion: 0.40
Nodes (6): Backend checks job (go test, vet), CI Workflow, FLC_TEST_DATABASE_DSN, Frontend checks job (npm ci, lint, test, build), Migration integration test (internal/migrations), Postgres 16 test service (flc_test)

### Community 20 - "zayavkas"
Cohesion: 0.16
Nodes (18): zayavkas, measurement_units, zayavka_cargo_items, zayavka_vehicle_documents, warehouses, warehouse_kirim_items, warehouse_balance_items, warehouse_exceptions (+10 more)

### Community 21 - "ref_react"
Cohesion: 0.11
Nodes (69): InlineCreateCard(), LoadCargoTable(), AGENT_TYPES, AgentsPage(), getAgentTypeLabel(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load() (+61 more)

### Community 22 - "frontend/src/pages/IchkiKirimPage.jsx"
Cohesion: 0.26
Nodes (16): KirimAcceptDialog(), QTY_FIELDS, useAuth(), load(), IchkiKirimPage(), KirimZayavkaDetailPage(), acceptWarehouseKirim(), acceptWarehouseTransferKirim() (+8 more)

### Community 23 - "frontend/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.12
Nodes (30): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), downloadCsv(), WarehouseExceptionsPage(), load(), fetchAgentReport() (+22 more)

### Community 24 - "frontend/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.08
Nodes (46): buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), CapacityRow(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker() (+38 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "Store"
Cohesion: 0.19
Nodes (11): main(), main(), Connect(), Init(), TestFreshDatabaseMigrations(), Run(), Apply(), Repo (+3 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.10
Nodes (19): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx(), Repo (+11 more)

### Community 28 - "Info"
Cohesion: 0.16
Nodes (5): ServerModel, ServerModel, isPasswordTooShort(), Info(), Warn()

### Community 29 - "Repo"
Cohesion: 0.08
Nodes (34): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableItem, CashPayableResponse, CashReceiverParty, PartyAdvanceBalance, Agent (+26 more)

### Community 30 - "Repo"
Cohesion: 0.14
Nodes (11): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, parseCargoReadyAt() (+3 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.20
Nodes (12): LoginPage, Logo(), MenuColumns(), MenuItem(), Navbar(), loadAlerts(), isSectionActive(), NAV_SECTIONS (+4 more)

### Community 33 - "Client"
Cohesion: 0.12
Nodes (12): loginAttempt, Client, isTokenError(), GpsTrackPoint, Repo, parseExpectedArrivalDate(), TestParseExpectedArrivalDate(), TestValidateAndParseArrivalDates() (+4 more)

### Community 34 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.09
Nodes (36): HarajatlarCard(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel() (+28 more)

### Community 35 - "frontend — копия/src/utils/money.js"
Cohesion: 0.10
Nodes (40): LoadSummaryStrip(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime(), MetaCell() (+32 more)

### Community 36 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.14
Nodes (22): ConfirmDialog(), UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection() (+14 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.17
Nodes (22): AGENT_SOURCE_SETTLE_KINDS, emptySummary, month, agentPaidCny(), agentPaidUsd(), agentRemainingCny(), agentRemainingUsd(), ALL_CASH_KINDS (+14 more)

### Community 40 - "ref_react_router_dom"
Cohesion: 0.19
Nodes (14): AppLayout(), Logo(), Navbar(), AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser() (+6 more)

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "Plate"
Cohesion: 0.14
Nodes (28): Money2(), EMPTY_DATA, getTransferStatusLabel(), OVERDUE_TYPES, ZayavkaAlertsPage(), BALANCE_STATUS_LABELS, ExceptionTable(), formatQty() (+20 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.20
Nodes (16): fileSections, getFileExtensionLabel(), isImageFile(), TrackingDetailPage(), load(), addTrackingExtraCost(), deleteTrackingFile(), fetchCashPayableDetail() (+8 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.19
Nodes (13): TestUploadSignatureDependsOnPathAndExpiry(), TestLoad(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), setupPayFixture(), TestAgentAdvanceGrantAndPay(), TestAgentAdvanceNeverNegative(), TestReceiverPayIntegration() (+5 more)

### Community 48 - "CashPayableDetailResponse"
Cohesion: 0.12
Nodes (15): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, CashPayableDetailResponse, CashPayableZayavka, WarehouseLedgerEntry, Repo, summarizeAgentLedger() (+7 more)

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
Cohesion: 0.27
Nodes (4): ServerModel, isAllowedTrackingFileType(), listTrackingFilesByType(), maskTrackingMoney()

### Community 54 - "ServerModel"
Cohesion: 0.22
Nodes (5): ServerModel, isAllowedTruckFileType(), listTruckFilesByType(), parseTripRef(), parseTruckID()

### Community 55 - "StartSrv"
Cohesion: 0.18
Nodes (12): StartSrv(), maxUploadSize(), md5Hex(), New(), signature(), TestLocationsCachesTokenAndParses(), TestNotConfigured(), TestSignature() (+4 more)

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

### Community 62 - "frontend — копия/src/pages/MoliyaOmborPage.jsx"
Cohesion: 0.19
Nodes (17): MoliyaSummary(), MoliyaChiqimPage(), handleVoid(), load(), loadPayable(), refreshPayable(), emptySummary, MoliyaOmborPage() (+9 more)

### Community 65 - "fetchWarehouses"
Cohesion: 0.10
Nodes (34): BalansPage(), loadBalance(), loadWarehouses(), STATUS_LABELS, KirimCreatePage(), loadCargo(), loadWarehouses(), loadBalance() (+26 more)

### Community 66 - "frontend — копия/src/components/moliya/MoliyaShared.jsx"
Cohesion: 0.19
Nodes (15): AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), ReceiverAccountPanel(), loadFormUnpaid(), FinalStatusCell(), ReceiversPage(), init() (+7 more)

### Community 67 - "frontend — копия/src/pages/MoliyaKirimPage.jsx"
Cohesion: 0.20
Nodes (17): emptySummary, MoliyaKirimPage(), applyReceiverUnpaid(), handleCreate(), handleVoid(), load(), loadUnpaid(), openCreateFromUnpaid() (+9 more)

### Community 68 - "Repo"
Cohesion: 0.17
Nodes (11): RateTripRequest, SaveTruckRequest, Truck, Repo, isUniqueViolation(), NormalizePlateNumber(), normalizeTruckRequest(), plateKey() (+3 more)

### Community 69 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

### Community 70 - "frontend/src/contexts/AuthContext.jsx"
Cohesion: 0.22
Nodes (10): AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser(), AdminRoute(), ProtectedRoute(), fetchProfile() (+2 more)

### Community 71 - "ZayavkaCostBreakdown"
Cohesion: 0.24
Nodes (8): ZayavkaCostBreakdown, ZayavkaReportDetail, ZayavkaReportFilter, Repo, roundBreakdown(), splitCostComponents(), ZayavkaReportCostLine, ZayavkaReportPosition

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

### Community 78 - ".AcceptWarehouseKirim"
Cohesion: 0.31
Nodes (7): AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot(), markTripArrivedTx(), isValidExceptionCode()

### Community 79 - "frontend/src/components/LongTextAssist.jsx"
Cohesion: 0.42
Nodes (7): AppLayout(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

### Community 85 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.19
Nodes (13): downloadCargoTemplate(), findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, findHeaderIndex() (+5 more)

### Community 131 - "frontend/src/contexts/ToastContext.jsx"
Cohesion: 0.48
Nodes (5): ToastContext, ToastProvider(), registerToastHandlers(), createSafeId(), isSecureContext()

### Community 132 - "config.go"
Cohesion: 0.33
Nodes (9): applyEnvironment(), Config, DatabaseConfig, Load(), TestLoadErrors(), GPSConfig, JWTConfig, LogConfig (+1 more)

### Community 133 - "Utils"
Cohesion: 0.21
Nodes (6): loginLimiter, newLoginLimiter(), requestTimeout(), ParsedToken, fmtAny(), Utils

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 137 - "GinMiddleware"
Cohesion: 0.22
Nodes (8): Debug(), Error(), extractResponseError(), Fatal(), GinMiddleware(), isReadOnlyMethod(), TestExtractResponseError(), TestIsReadOnlyMethod()

### Community 138 - "frontend/src/utils/zayavkaAlerts.js"
Cohesion: 0.46
Nodes (6): ALERT_FILTERS, getEmptyAlertMessage(), getExceptionWarehouseLink(), getOverdueActionLink(), shouldShowExceptionsSection(), shouldShowOverdueSection()

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "frontend/src/utils/money.js"
Cohesion: 0.23
Nodes (15): fx(), LoadSummaryStrip(), UsdCurrencyPage(), load(), updateChinaTruckSettings(), formatCny(), formatCnyApprox(), formatCnyApproxMasked() (+7 more)

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 143 - "devDependencies"
Cohesion: 0.29
Nodes (7): devDependencies, oxlint, @types/react, @types/react-dom, vite, @vitejs/plugin-react, vitest

### Community 144 - "frontend/src/utils/cargoPricing.js"
Cohesion: 0.67
Nodes (5): allocateAmountByCW(), buildPricedCargoLines(), computeChargeableShares(), scaleCargoLoad(), summarizeLoad()

### Community 148 - "frontend — копия/src/components/LongTextAssist.jsx"
Cohesion: 0.52
Nodes (6): isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

### Community 149 - ".UpdateUzbekistanTruckSettings"
Cohesion: 0.40
Nodes (3): UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, Repo

### Community 150 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, test

### Community 152 - "buildSegments"
Cohesion: 0.80
Nodes (4): buildSegments(), formatDistance(), formatDuration(), haversineMeters()

### Community 153 - "frontend — копия/src/pages/ZayavkaListPage.jsx"
Cohesion: 0.60
Nodes (4): ZayavkaListPage(), init(), fetchActiveZayavkas(), formatStatusProgress()

### Community 154 - "moneyPair"
Cohesion: 0.67
Nodes (3): TestMoneyPairExclusive(), moneyPair(), TestMoneyPair()

## Knowledge Gaps
- **214 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsPoint`, `ServerModel`, `AddTrackingExtraCostRequest` (+209 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 352 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **61 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `parseTripRef()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsPoint` to the rest of the system?**
  _214 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.08965752645352144 - nodes in this community are weakly interconnected._
- **Why does `Modal()` connect `formatMoneyWithCny` to `frontend — копия/src/services/api.js`, `frontend — копия/src/pages/MoliyaKirimPage.jsx`, `frontend — копия/src/utils/money.js`, `frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx`, `frontend — копия/src/pages/TrackingDetailPage.jsx`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `frontend — копия/src/services/api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0824524312896406 - nodes in this community are weakly interconnected._
- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `github.com/gin-gonic/gin.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.08048780487804878 - nodes in this community are weakly interconnected._