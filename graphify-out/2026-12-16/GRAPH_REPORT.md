# Graph Report - FLC  (2026-12-10)

## Corpus Check
- 410 files · ~211,731 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .css 9, (none) 7, .bin 6)

## Summary
- 2636 nodes · 10112 edges · 149 communities (87 shown, 62 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 244 edges (avg confidence: 0.85)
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
- frontend — копия/src/pages/WarehouseExceptionsPage.jsx
- Repo
- frontend — копия/src/App.jsx
- frontend — копия/src/utils/moliya.js
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- ref_react_router_dom
- frontend/package.json
- frontend — копия/src/pages/KirimZayavkaDetailPage.jsx
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- WarehouseException
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- Skeleton
- seed_demo.py
- Position
- ref_react
- FLC deployment and operations
- Run
- database/sql.Tx
- Info
- Repo
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- ref_vitest
- frontend/src/services/api.js
- frontend — копия/src/pages/TrackingCreatePage.jsx
- time.Time
- frontend — копия/package.json
- ServerModel
- protocol.go
- roundMoney
- dispatchWarehouseChiqimLineTx
- frontend/src/pages/KirimZayavkaDetailPage.jsx
- ServerModel
- ZayavkaDocumentsPage.jsx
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
- .UpdateUzbekistanTruckSettings
- agent_ledger_entries
- cargo_unit_costs
- Configure
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- frontend — копия/src/pages/UserDetailPage.jsx
- CLAUDE.md
- #root mount + /src/main.jsx module
- frontend/src/utils/money.js
- params.go
- Repo
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- CashAmountExceedsError
- .AcceptWarehouseKirim
- buildSegments
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- .sendGpsCommand
- .handle
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- dependencies
- summarizeCashMovements
- devDependencies
- config.go
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- scripts
- frontend/src/pages/TrackingDetailPage.jsx
- frontend/src/utils/permissionGroups.js
- Card
- React + Vite
- .markGpsOnline
- ChinaTruckSettings
- .listPayableClients

## God Nodes (most connected - your core abstractions)
1. `Card()` - 106 edges
2. `Page()` - 90 edges
3. `PageHeader()` - 89 edges
4. `Skeleton()` - 87 edges
5. `EmptyState()` - 86 edges
6. `Button()` - 82 edges
7. `Field()` - 72 edges
8. `roundMoney()` - 56 edges
9. `Badge()` - 55 edges
10. `App()` - 52 edges

## Surprising Connections (you probably didn't know these)
- `TestCommandEncoding()` --calls--> `nextFrame()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestParseHeartbeatAndAlarm()` --calls--> `nextFrame()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `Configure()` --calls--> `PatchServer()`  [INFERRED]
  backend/internal/neoway/modem.go → backend/internal/neoway/params.go
- `Configure()` --calls--> `ReadServer()`  [INFERRED]
  backend/internal/neoway/modem.go → backend/internal/neoway/params.go
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (149 total, 62 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.11
Nodes (45): gpsCommandRequest, gpsEcoRequest, gpsUsbConfigureRequest, TruckTrip, TruckTripFilter, TruckTripSummary, CreateWarehouseTransferRequest, ZayavkaReportResponse (+37 more)

### Community 1 - "GpsTestPage.jsx"
Cohesion: 0.14
Nodes (24): BASE_LAYERS, BaseLayers(), DEFAULT_CENTER, DevicesView(), FitPoints(), FlyTo(), formatDate(), GpsTestPage() (+16 more)

### Community 2 - "frontend — копия/src/services/api.js"
Cohesion: 0.07
Nodes (41): ToastContext, ToastProvider(), useToast(), ChinaTransitPage(), load(), statusLabel(), availableOf(), ChiqimCreatePage() (+33 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.06
Nodes (11): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel (+3 more)

### Community 4 - "context.Context"
Cohesion: 0.05
Nodes (21): GpsAlarm, GpsDevice, GpsDeviceStatus, GpsTcpPoint, Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User (+13 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.06
Nodes (58): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+50 more)

### Community 6 - "Repo"
Cohesion: 0.08
Nodes (18): maskBalanceItemMoney(), maskBalanceItemsMoney(), maskCostSummary(), CashMovementsResponse, Agent, CargoCostSummary, Warehouse, WarehouseBalanceItem (+10 more)

### Community 7 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.09
Nodes (42): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel() (+34 more)

### Community 8 - "Repo"
Cohesion: 0.07
Nodes (26): maskTrackingCargoMoney(), CreateTrackingRequest, Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine (+18 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.05
Nodes (63): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+55 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.05
Nodes (120): Modal(), AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource() (+112 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (124): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+116 more)

### Community 12 - "ref_react_router_dom"
Cohesion: 0.10
Nodes (41): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSource() (+33 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.12
Nodes (16): axios, exceljs, oxlint, react, react-dom, react-router-dom, @types/react, @types/react-dom (+8 more)

### Community 14 - "frontend — копия/src/pages/KirimZayavkaDetailPage.jsx"
Cohesion: 0.28
Nodes (12): IchkiKirimPage(), loadWarehouses(), KirimZayavkaDetailPage(), acceptWarehouseKirim(), acceptWarehouseTransferKirim(), fetchPendingWarehouseTransfers(), fetchWarehouseZayavkaKirim(), buildKirimAcceptPayload() (+4 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.07
Nodes (57): findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, CargoItemsEditor(), FinalStatusCell() (+49 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.12
Nodes (35): CargoItemsEditor(), init(), init(), init(), init(), init(), initialForm, ZayavkaCreatePage() (+27 more)

### Community 17 - "WarehouseException"
Cohesion: 0.12
Nodes (17): DashboardAlerts, DashboardFinance, DashboardParty, DashboardTruck, DashboardTrucks, DashboardWarehouses, WarehouseException, ZayavkaAlertOverdueItem (+9 more)

### Community 18 - "ServerModel"
Cohesion: 0.11
Nodes (8): defaultChiqimKinds(), defaultKirimKinds(), defaultOmborKinds(), ServerModel, parseCashFilter(), respondCashCreated(), CashMovementFilter, cashMovementSelectSQL()

### Community 19 - "Backend checks job (go test, vet)"
Cohesion: 0.40
Nodes (6): Backend checks job (go test, vet), CI Workflow, FLC_TEST_DATABASE_DSN, Frontend checks job (npm ci, lint, test, build), Migration integration test (internal/migrations), Postgres 16 test service (flc_test)

### Community 20 - "zayavkas"
Cohesion: 0.16
Nodes (18): zayavkas, measurement_units, zayavka_cargo_items, zayavka_vehicle_documents, warehouses, warehouse_kirim_items, warehouse_balance_items, warehouse_exceptions (+10 more)

### Community 21 - "Skeleton"
Cohesion: 0.12
Nodes (45): GpsEcoDialog(), InlineCreateCard(), useToast(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), LoginPage() (+37 more)

### Community 22 - "seed_demo.py"
Cohesion: 0.14
Nodes (9): call(), client_debt_phase(), day(), ensure_named(), login(), main(), money(), print_dashboard() (+1 more)

### Community 23 - "Position"
Cohesion: 0.17
Nodes (12): gpsTCPSink, deviceTime(), toDeviceStatus(), TestParseHeartbeatAndAlarm(), AlarmName(), Position, Status, ParseAlarm() (+4 more)

### Community 24 - "ref_react"
Cohesion: 0.08
Nodes (45): deviceMeta(), GpsDevicePicker(), buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), LoadCargoTable(), CapacityRow() (+37 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "Run"
Cohesion: 0.18
Nodes (13): TestFreshDatabaseMigrations(), Run(), All(), Apply(), endGpsAssignmentsTx(), TestGpsAssignmentTrackingFlow(), TestGpsPointsOnlyWhileAssigned(), TestUpdateTracking() (+5 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.09
Nodes (26): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, agentAdvanceBalance(), lockAgentTx(), ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx() (+18 more)

### Community 28 - "Info"
Cohesion: 0.11
Nodes (12): StartSrv(), ServerModel, ServerModel, isPasswordTooShort(), maxUploadSize(), requestTimeout(), Debug(), Error() (+4 more)

### Community 29 - "Repo"
Cohesion: 0.17
Nodes (16): CashMovement, CashPayableItem, CashPayableResponse, CashReceiverParty, Repo, scanCashMovement(), sumAgentPayableUnpaidTotals(), sumPayableUnpaidTotals() (+8 more)

### Community 30 - "Repo"
Cohesion: 0.14
Nodes (11): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, parseCargoReadyAt() (+3 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.15
Nodes (18): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+10 more)

### Community 33 - "ref_vitest"
Cohesion: 0.13
Nodes (17): HScrollList(), allocateAmountByCW(), buildPricedCargoLines(), computeChargeableShares(), scaleCargoLoad(), summarizeLoad(), now, getVirtualRange() (+9 more)

### Community 34 - "frontend/src/services/api.js"
Cohesion: 0.09
Nodes (28): ToastContext, ToastProvider(), load(), UserDetailPage(), loadData(), UzbekistanTruckSettingsPage(), load(), load() (+20 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.07
Nodes (52): HarajatlarCard(), LoadSummaryStrip(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init() (+44 more)

### Community 36 - "time.Time"
Cohesion: 0.27
Nodes (7): gpsPoint, GpsAssignment, GpsTrackPoint, Repo, scanGpsAssignments(), parseExpectedArrivalDate(), TestParseExpectedArrivalDate()

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "ServerModel"
Cohesion: 0.13
Nodes (6): ServerModel, ServerModel, FromContext(), ParsedToken, fmtAny(), Utils

### Community 39 - "protocol.go"
Cohesion: 0.19
Nodes (20): mustHex(), TestCommandReply(), TestCRCAndAck(), TestFrameSplitAndGarbage(), TestParseLogin(), TestParsePosition(), TestParseSouthWest(), TestServerSession() (+12 more)

### Community 40 - "roundMoney"
Cohesion: 0.10
Nodes (26): CashMovementSummary, PartyAdvanceBalance, ZayavkaCostBreakdown, ZayavkaReportDetail, ZayavkaReportFilter, Repo, sumAgentAdvances(), cashRegisterFromReceiverAdvances() (+18 more)

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "frontend/src/pages/KirimZayavkaDetailPage.jsx"
Cohesion: 0.18
Nodes (20): loadWarehouses(), IchkiKirimPage(), loadWarehouses(), KirimCreatePage(), loadCargo(), loadWarehouses(), KirimZayavkaDetailPage(), init() (+12 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "ZayavkaDocumentsPage.jsx"
Cohesion: 0.18
Nodes (17): useSignedUploadUrls(), isImagePath(), TransferDetailPage(), load(), documentSections, getFileExtensionLabel(), getFileKind(), isImageFile() (+9 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.11
Nodes (23): TestUploadSignatureDependsOnPathAndExpiry(), extractResponseError(), isReadOnlyMethod(), TestExtractResponseError(), TestIsReadOnlyMethod(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestMoneyPairExclusive() (+15 more)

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
Cohesion: 0.24
Nodes (4): ServerModel, isAllowedTrackingFileType(), listTrackingFilesByType(), maskTrackingMoney()

### Community 54 - "ServerModel"
Cohesion: 0.22
Nodes (5): ServerModel, isAllowedTruckFileType(), listTruckFilesByType(), parseTripRef(), parseTruckID()

### Community 55 - ".UpdateUzbekistanTruckSettings"
Cohesion: 0.40
Nodes (3): UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, Repo

### Community 56 - "agent_ledger_entries"
Cohesion: 0.29
Nodes (7): agents, agents_name_type_active_uidx, agent_ledger_agent_created_idx, agent_ledger_entries, agent_ledger_exception_charge_uidx, agent_ledger_tracking_charge_uidx, agent_ledger_type_created_idx

### Community 57 - "cargo_unit_costs"
Cohesion: 0.27
Nodes (8): cargo_unit_costs, cargo_unit_costs_agent_created_idx, cargo_unit_costs_cargo_created_idx, cargo_unit_costs_tracking_idx, china_truck_settings, agent_ledger_entries_transfer_charge_uidx, cargo_unit_costs_transfer_idx, uzbekistan_truck_settings

### Community 58 - "Configure"
Cohesion: 0.19
Nodes (10): loginAttempt, loginLimiter, newLoginLimiter(), Configure(), isATPort(), ListPorts(), openModem(), modem (+2 more)

### Community 59 - ".signUploadURL"
Cohesion: 0.31
Nodes (4): escapeUploadPath(), ServerModel, safeUploadPath(), TestSafeUploadPath()

### Community 60 - "warehouse_transfer_lines"
Cohesion: 0.33
Nodes (8): warehouse_transfer_lines, warehouse_transfer_lines_balance_idx, warehouse_transfer_lines_zayavka_idx, warehouse_transfers, warehouse_transfers_to_status_idx, warehouse_transfer_lines_balance_open_idx, warehouse_transfer_lines_cargo_idx, warehouse_transfer_lines_transfer_idx

### Community 61 - "warehouse_ledger_entries"
Cohesion: 0.33
Nodes (7): cash_movements_warehouse_created_idx, warehouse_ledger_entries, warehouse_ledger_tracking_charge_uidx, warehouse_ledger_transfer_charge_uidx, warehouse_ledger_warehouse_created_idx, warehouse_ledger_tracking_extra_uidx, warehouse_ledger_transfer_extra_uidx

### Community 62 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.11
Nodes (28): ConfirmDialog(), UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection() (+20 more)

### Community 65 - "frontend/src/utils/money.js"
Cohesion: 0.28
Nodes (12): ChinaTruckSettingsPage(), load(), UsdCurrencyPage(), load(), fetchChinaTruckSettings(), updateChinaTruckSettings(), formatCny(), formatCnyApprox() (+4 more)

### Community 66 - "params.go"
Cohesion: 0.26
Nodes (10): ParseServer(), PatchServer(), readField(), ReadServer(), backup(), TestParseServer(), TestPatchServerMatchesManualFile(), TestPatchServerSynthetic() (+2 more)

### Community 68 - "Repo"
Cohesion: 0.20
Nodes (9): RateTripRequest, SaveTruckRequest, Truck, Repo, isUniqueViolation(), normalizeTruckRequest(), plateKey(), scanTruck() (+1 more)

### Community 69 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

### Community 71 - ".AcceptWarehouseKirim"
Cohesion: 0.28
Nodes (7): AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot(), isValidExceptionCode(), kirimCommentRequired()

### Community 72 - "buildSegments"
Cohesion: 0.80
Nodes (4): buildSegments(), formatDistance(), formatDuration(), haversineMeters()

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

### Community 78 - ".sendGpsCommand"
Cohesion: 0.36
Nodes (4): TestGpsEcoCommand(), ServerModel, gpsEcoCommand(), validGpsCommand()

### Community 79 - ".handle"
Cohesion: 0.15
Nodes (5): TestCommandEncoding(), Command(), Server, session, Sink

### Community 85 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom

### Community 86 - "summarizeCashMovements"
Cohesion: 0.40
Nodes (6): cashKindAffectsCashIn(), cashKindAffectsCashOut(), receiverPaidKinds(), summarizeCashMovements(), TestReceiverPaidKinds(), TestSummarizeCashMovements()

### Community 131 - "devDependencies"
Cohesion: 0.29
Nodes (7): devDependencies, oxlint, @types/react, @types/react-dom, vite, @vitejs/plugin-react, vitest

### Community 132 - "config.go"
Cohesion: 0.18
Nodes (16): main(), main(), applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors() (+8 more)

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 137 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, test

### Community 138 - "frontend/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.10
Nodes (42): ConfirmDialog(), GpsUsbDialog(), KirimAcceptDialog(), QTY_FIELDS, fx(), LoadSummaryStrip(), EMPTY, TruckFormDialog() (+34 more)

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "Card"
Cohesion: 0.09
Nodes (69): RFC-3339, Money2(), StarRating(), STARS, ChinaTransitPage(), AlertsCard(), FinanceCard(), HomePage() (+61 more)

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 145 - "ChinaTruckSettings"
Cohesion: 0.33
Nodes (4): CargoUnitCost, ChinaTruckSettings, UpdateChinaTruckSettingsRequest, Repo

### Community 149 - ".listPayableClients"
Cohesion: 0.22
Nodes (9): CashPayableClient, applyPayableSideAmounts(), Repo, normalizeSettleSide(), settlementKindFilter(), settleSideAllowsAgent(), settleSideAllowsWarehouse(), splitSourceShare() (+1 more)

## Knowledge Gaps
- **217 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsCommandRequest`, `gpsEcoRequest`, `gpsUsbConfigureRequest` (+212 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 378 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **62 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `leaflet` connect `GpsTestPage.jsx` to `frontend/package.json`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsCommandRequest` to the rest of the system?**
  _217 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.10658583631854505 - nodes in this community are weakly interconnected._
- **Why does `react-leaflet` connect `frontend/package.json` to `GpsTestPage.jsx`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Should `GpsTestPage.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14153846153846153 - nodes in this community are weakly interconnected._
- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `frontend — копия/src/services/api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06948051948051948 - nodes in this community are weakly interconnected._