# Graph Report - FLC  (2026-11-05)

## Corpus Check
- 380 files · ~190,472 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 8, (none) 7, .work 1)

## Summary
- 2398 nodes · 8992 edges · 150 communities (86 shown, 64 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 195 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bad6f29a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m_zayavka.go
- frontend/src/pages/TrackingListPage.jsx
- Badge
- github.com/gin-gonic/gin.Context
- context.Context
- frontend/src/App.jsx
- Repo
- fetchWarehouses
- roundMoney
- frontend — копия/src/App.jsx
- frontend — копия/src/utils/moliya.js
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- frontend/src/services/api.js
- frontend/package.json
- .ListCashMovements
- frontend — копия/src/services/api.js
- frontend/src/pages/ZayavkaDetailPage.jsx
- TruckReportPage.jsx
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- Card
- frontend/src/pages/IchkiKirimPage.jsx
- Fields
- frontend/src/pages/TrackingCreatePage.jsx
- FLC deployment and operations
- frontend — копия/src/pages/ReceiversPage.jsx
- database/sql.Tx
- Info
- .listPayableClients
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- Client
- Store
- frontend — копия/src/pages/TrackingCreatePage.jsx
- frontend — копия/src/pages/UserDetailPage.jsx
- frontend — копия/package.json
- frontend/src/pages/UserDetailPage.jsx
- AgentLedgerEntry
- frontend — копия/src/pages/TrackingDetailPage.jsx
- dispatchWarehouseChiqimLineTx
- frontend/src/pages/ZayavkaAlertsPage.jsx
- ServerModel
- ref_react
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
- frontend/src/contexts/AuthContext.jsx
- agent_ledger_entries
- cargo_unit_costs
- ServerModel
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- ref_vitest
- CLAUDE.md
- #root mount + /src/main.jsx module
- formatMoneyWithCny
- validateAndParseArrivalDates
- ServerModel
- Repo
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- GinMiddleware
- frontend — копия/src/utils/utils.test.js
- ChinaTruckSettings
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- frontend/src/components/LongTextAssist.jsx
- .UpdateUzbekistanTruckSettings
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- ServerModel
- frontend/src/utils/zayavkaExcel.js
- frontend/src/contexts/ToastContext.jsx
- config.go
- StartSrv
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- New
- .AdminDashboard
- frontend/src/utils/permissionGroups.js
- frontend/src/utils/cargoPricing.js
- React + Vite
- frontend — копия/src/components/LongTextAssist.jsx
- HScrollList.jsx
- ServerModel
- ServerModel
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
8. `roundMoney()` - 53 edges
9. `App()` - 52 edges
10. `formatDateTime()` - 52 edges

## Surprising Connections (you probably didn't know these)
- `TestSafeUploadPath()` --calls--> `safeUploadPath()`  [INFERRED]
  backend/internal/api/static_test.go → backend/internal/api/static.go
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `TestResolveCashKindMutual()` --calls--> `resolveCashKind()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `summarizeCashMovements()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash.go → backend/internal/store/r_money.go
- `TestSummarizeCashMovements()` --calls--> `summarizeCashMovements()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (150 total, 64 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.08
Nodes (60): gpsPoint, maskTrackingCargoMoney(), Init(), CreateTrackingRequest, TrackingCargoItem, TruckTrip, TruckTripFilter, TruckTripSummary (+52 more)

### Community 1 - "frontend/src/pages/TrackingListPage.jsx"
Cohesion: 0.14
Nodes (20): BASE_LAYERS, DEFAULT_CENTER, FitBounds(), GpsTestPage(), markerIcon, readSavedLayer(), RememberLayer(), FILTERS (+12 more)

### Community 2 - "Badge"
Cohesion: 0.17
Nodes (26): fx(), LoadSummaryStrip(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSource(), ChinaTransitPage(), TransferDetailPage() (+18 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.09
Nodes (5): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.07
Nodes (13): Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User, MeasurementUnit, Region, YurType, Repo (+5 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.08
Nodes (44): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+36 more)

### Community 6 - "Repo"
Cohesion: 0.07
Nodes (22): maskBalanceItemMoney(), maskBalanceItemsMoney(), maskCostSummary(), WarehouseException, ZayavkaAlertOverdueItem, ZayavkaAlertsResponse, Agent, CargoCostSummary (+14 more)

### Community 7 - "fetchWarehouses"
Cohesion: 0.12
Nodes (24): ToastContext, ToastProvider(), useToast(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT, formatDateTime() (+16 more)

### Community 8 - "roundMoney"
Cohesion: 0.07
Nodes (31): Tracking, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine, ZayavkaCostBreakdown, ZayavkaReportDetail, ZayavkaReportFilter (+23 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.05
Nodes (61): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+53 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.06
Nodes (103): AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), canPayClientSource(), ledgerTypeLabel(), MoliyaChiqimDetailPage(), canPayClientRow() (+95 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (124): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+116 more)

### Community 12 - "frontend/src/services/api.js"
Cohesion: 0.10
Nodes (32): ConfirmDialog(), StarRating(), STARS, EMPTY, TruckFormDialog(), extensionLabel(), fileName(), isImagePath() (+24 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.05
Nodes (38): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom (+30 more)

### Community 14 - ".ListCashMovements"
Cohesion: 0.15
Nodes (10): CashMovementsResponse, CashMovementSummary, PartyAdvanceBalance, Receiver, Supplier, sumAgentAdvances(), CashMovementFilter, cashRegisterFromReceiverAdvances() (+2 more)

### Community 15 - "frontend — копия/src/services/api.js"
Cohesion: 0.06
Nodes (65): CargoItemsEditor(), formatNum(), TruckCapacityMeter(), MeasurementUnitsPage(), init(), RegionsPage(), init(), SuppliersPage() (+57 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.10
Nodes (45): CargoItemsEditor(), CapacityRow(), formatNum(), TruckCapacityMeter(), init(), init(), init(), init() (+37 more)

### Community 17 - "TruckReportPage.jsx"
Cohesion: 0.12
Nodes (35): RFC-3339, Money2(), CommentCell(), FILTER_KEYS, RATED_OPTIONS, toDateInput(), tripHref(), tripKey() (+27 more)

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
Cohesion: 0.16
Nodes (48): InlineCreateCard(), LoadCargoTable(), AGENT_TYPES, AgentsPage(), getAgentTypeLabel(), BalansPage(), STATUS_LABELS, ChinaTruckSettingsPage() (+40 more)

### Community 22 - "frontend/src/pages/IchkiKirimPage.jsx"
Cohesion: 0.34
Nodes (12): KirimAcceptDialog(), useAuth(), IchkiKirimPage(), KirimZayavkaDetailPage(), acceptWarehouseKirim(), acceptWarehouseTransferKirim(), fetchPendingWarehouseTransfers(), fetchWarehouseZayavkaKirim() (+4 more)

### Community 23 - "Fields"
Cohesion: 0.11
Nodes (31): QTY_FIELDS, AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), UzbekistanTruckSettingsPage(), load(), downloadCsv() (+23 more)

### Community 24 - "frontend/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.08
Nodes (50): buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), ratingMeta(), TruckPicker(), ZayavkaMultiPicker(), useToast() (+42 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "frontend — копия/src/pages/ReceiversPage.jsx"
Cohesion: 0.36
Nodes (9): AccountCard(), ReceiverAccountPanel(), FinalStatusCell(), ReceiversPage(), init(), createReceiver(), deleteReceiver(), hasMoney() (+1 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.10
Nodes (19): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx(), Repo (+11 more)

### Community 28 - "Info"
Cohesion: 0.14
Nodes (6): ServerModel, ServerModel, isPasswordTooShort(), Error(), Info(), Warn()

### Community 29 - ".listPayableClients"
Cohesion: 0.21
Nodes (9): CashPayableClient, applyPayableSideAmounts(), Repo, normalizeSettleSide(), settlementKindFilter(), settleSideAllowsAgent(), settleSideAllowsWarehouse(), splitSourceShare() (+1 more)

### Community 30 - "Repo"
Cohesion: 0.14
Nodes (11): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, parseCargoReadyAt() (+3 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.27
Nodes (9): Logo(), MenuColumns(), MenuItem(), Navbar(), loadAlerts(), isSectionActive(), NAV_SECTIONS, fetchZayavkaAlerts() (+1 more)

### Community 33 - "Client"
Cohesion: 0.23
Nodes (5): Client, isTokenError(), Device, envelope, Location

### Community 34 - "Store"
Cohesion: 0.16
Nodes (13): main(), main(), Connect(), Debug(), Fatal(), TestFreshDatabaseMigrations(), Run(), All() (+5 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.09
Nodes (36): ConfirmDialog(), HarajatlarCard(), LoadSummaryStrip(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel() (+28 more)

### Community 36 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.16
Nodes (23): UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection(), ZayavkaCargoDetailPage() (+15 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "frontend/src/pages/UserDetailPage.jsx"
Cohesion: 0.27
Nodes (13): UserDetailPage(), loadData(), deleteUser(), fetchUser(), updateUserPassword(), updateUserPermission(), updateUserRole(), CreateSidePanel() (+5 more)

### Community 39 - "AgentLedgerEntry"
Cohesion: 0.15
Nodes (12): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, WarehouseLedgerEntry, Repo, summarizeAgentLedger(), TestSummarizeAgentLedger(), moneyInput() (+4 more)

### Community 40 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.17
Nodes (22): useSignedUploadUrls(), fileSections, getFileExtensionLabel(), isImageFile(), TrackingDetailPage(), load(), moneyLabel(), isImagePath() (+14 more)

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "frontend/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.38
Nodes (10): EMPTY_DATA, getTransferStatusLabel(), OVERDUE_TYPES, ZayavkaAlertsPage(), ALERT_FILTERS, getEmptyAlertMessage(), getExceptionWarehouseLink(), getOverdueActionLink() (+2 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "ref_react"
Cohesion: 0.12
Nodes (24): Modal(), ChinaTruckSettingsPage(), load(), IchkiKirimPage(), loadWarehouses(), KirimZayavkaDetailPage(), UsdCurrencyPage(), load() (+16 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.14
Nodes (18): TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestMoneyPairExclusive(), setupPayFixture(), TestAgentAdvanceGrantAndPay(), TestAgentAdvanceNeverNegative(), TestReceiverPayIntegration(), TestCheckLanesWithinLimit() (+10 more)

### Community 48 - "CashPayableDetailResponse"
Cohesion: 0.11
Nodes (21): CashMovement, CashPayableDetailResponse, CashPayableItem, CashPayableResponse, CashPayableZayavka, CashReceiverParty, agentAdvanceBalance(), lockAgentTx() (+13 more)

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

### Community 55 - "frontend/src/contexts/AuthContext.jsx"
Cohesion: 0.22
Nodes (10): AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser(), AdminRoute(), ProtectedRoute(), fetchProfile() (+2 more)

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
Cohesion: 0.36
Nodes (3): escapeUploadPath(), ServerModel, safeUploadPath()

### Community 60 - "warehouse_transfer_lines"
Cohesion: 0.33
Nodes (8): warehouse_transfer_lines, warehouse_transfer_lines_balance_idx, warehouse_transfer_lines_zayavka_idx, warehouse_transfers, warehouse_transfers_to_status_idx, warehouse_transfer_lines_balance_open_idx, warehouse_transfer_lines_cargo_idx, warehouse_transfer_lines_transfer_idx

### Community 61 - "warehouse_ledger_entries"
Cohesion: 0.33
Nodes (7): cash_movements_warehouse_created_idx, warehouse_ledger_entries, warehouse_ledger_tracking_charge_uidx, warehouse_ledger_transfer_charge_uidx, warehouse_ledger_warehouse_created_idx, warehouse_ledger_tracking_extra_uidx, warehouse_ledger_transfer_extra_uidx

### Community 62 - "ref_vitest"
Cohesion: 0.26
Nodes (9): FILTERS, TrackingListPage(), init(), zayavkaLabel(), fetchTrackings(), getArrivalStatus(), parseDay(), now (+1 more)

### Community 65 - "formatMoneyWithCny"
Cohesion: 0.11
Nodes (37): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel() (+29 more)

### Community 66 - "validateAndParseArrivalDates"
Cohesion: 0.40
Nodes (5): loginAttempt, parseExpectedArrivalDate(), TestParseExpectedArrivalDate(), TestValidateAndParseArrivalDates(), validateAndParseArrivalDates()

### Community 68 - "Repo"
Cohesion: 0.11
Nodes (18): RateTripRequest, SaveTruckRequest, Truck, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot() (+10 more)

### Community 69 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

### Community 70 - "GinMiddleware"
Cohesion: 0.40
Nodes (5): extractResponseError(), GinMiddleware(), isReadOnlyMethod(), TestExtractResponseError(), TestIsReadOnlyMethod()

### Community 71 - "frontend — копия/src/utils/utils.test.js"
Cohesion: 0.27
Nodes (9): ZayavkaListPage(), init(), fetchActiveZayavkas(), errorMessages, getErrorMessage(), getSuccessMessage(), successMessages, translateMessage() (+1 more)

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

### Community 78 - "frontend/src/components/LongTextAssist.jsx"
Cohesion: 0.42
Nodes (7): AppLayout(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

### Community 79 - ".UpdateUzbekistanTruckSettings"
Cohesion: 0.40
Nodes (3): UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, Repo

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.19
Nodes (13): findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, downloadCargoTemplate(), findHeaderIndex() (+5 more)

### Community 131 - "frontend/src/contexts/ToastContext.jsx"
Cohesion: 0.48
Nodes (5): ToastContext, ToastProvider(), registerToastHandlers(), createSafeId(), isSecureContext()

### Community 132 - "config.go"
Cohesion: 0.21
Nodes (12): TestSafeUploadPath(), TestUploadSignatureDependsOnPathAndExpiry(), applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors() (+4 more)

### Community 133 - "StartSrv"
Cohesion: 0.13
Nodes (12): loginLimiter, StartSrv(), maxUploadSize(), newLoginLimiter(), requestTimeout(), ParsedToken, fmtAny(), Utils (+4 more)

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 137 - "New"
Cohesion: 0.40
Nodes (6): md5Hex(), New(), signature(), TestLocationsCachesTokenAndParses(), TestNotConfigured(), TestSignature()

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "frontend/src/utils/cargoPricing.js"
Cohesion: 0.67
Nodes (5): allocateAmountByCW(), buildPricedCargoLines(), computeChargeableShares(), scaleCargoLoad(), summarizeLoad()

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 143 - "frontend — копия/src/components/LongTextAssist.jsx"
Cohesion: 0.52
Nodes (6): isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

## Knowledge Gaps
- **213 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsPoint`, `ServerModel`, `AddTrackingExtraCostRequest` (+208 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 351 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **64 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `fetchChinaTruckSettings()` connect `ref_react` to `frontend — копия/src/pages/TrackingCreatePage.jsx`, `frontend — копия/src/services/api.js`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsPoint` to the rest of the system?**
  _213 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.08376496797549429 - nodes in this community are weakly interconnected._
- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `frontend/src/pages/TrackingListPage.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14492753623188406 - nodes in this community are weakly interconnected._
- **Why does `Run()` connect `Store` to `m_zayavka.go`, `Info`, `context.Context`, `testing.T`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `github.com/gin-gonic/gin.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.09309309309309309 - nodes in this community are weakly interconnected._