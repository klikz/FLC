# Graph Report - FLC  (2026-12-09)

## Corpus Check
- 400 files · ~205,395 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: .css 9, (none) 7, .work 1)

## Summary
- 2569 nodes · 9812 edges · 144 communities (80 shown, 64 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 230 edges (avg confidence: 0.85)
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
- roundMoney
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
- Card
- seed_demo.py
- protocol.go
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
- frontend/src/services/api.js
- frontend — копия/src/pages/TrackingCreatePage.jsx
- time.Time
- frontend — копия/package.json
- StartSrv
- gt06_test.go
- EmptyState
- dispatchWarehouseChiqimLineTx
- agentAdvanceBalance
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
- ServerModel
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- frontend — копия/src/pages/UserDetailPage.jsx
- CLAUDE.md
- #root mount + /src/main.jsx module
- ServerModel
- .UzbekistanTruckSettingsGet
- Repo
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- CashAmountExceedsError
- ZayavkaCostBreakdown
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- Server
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- frontend/src/utils/zayavkaExcel.js
- config.go
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- frontend/src/pages/TrackingDetailPage.jsx
- frontend/src/utils/permissionGroups.js
- frontend/src/pages/ZayavkaAlertsPage.jsx
- React + Vite
- ServerModel
- .Dashboard
- ChinaTruckSettings
- ServerModel
- .listPayableClients

## God Nodes (most connected - your core abstractions)
1. `Card()` - 105 edges
2. `Page()` - 89 edges
3. `PageHeader()` - 88 edges
4. `EmptyState()` - 85 edges
5. `Skeleton()` - 85 edges
6. `Button()` - 76 edges
7. `Field()` - 68 edges
8. `roundMoney()` - 56 edges
9. `App()` - 52 edges
10. `Badge()` - 52 edges

## Surprising Connections (you probably didn't know these)
- `TestCRCAndAck()` --calls--> `Ack()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestCommandEncoding()` --calls--> `Command()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestParseLogin()` --calls--> `ParseIMEI()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestParsePosition()` --calls--> `ParsePosition()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestParseSouthWest()` --calls--> `ParsePosition()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (144 total, 64 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.11
Nodes (49): gpsPoint, maskCostSummary(), Init(), TruckTrip, TruckTripFilter, TruckTripSummary, CreateWarehouseTransferRequest, CargoCostSummary (+41 more)

### Community 1 - "GpsTestPage.jsx"
Cohesion: 0.20
Nodes (14): BASE_LAYERS, DEFAULT_CENTER, FitBounds(), GpsTestPage(), labelIcon(), markerIcon, readSavedLayer(), RememberLayer() (+6 more)

### Community 2 - "frontend — копия/src/services/api.js"
Cohesion: 0.05
Nodes (58): ToastContext, ToastProvider(), useToast(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), ChinaTransitPage() (+50 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.08
Nodes (7): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.06
Nodes (16): Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User, MeasurementUnit, Receiver, Region, Supplier (+8 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.06
Nodes (61): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+53 more)

### Community 6 - "Repo"
Cohesion: 0.09
Nodes (15): maskBalanceItemMoney(), maskBalanceItemsMoney(), Agent, Warehouse, WarehouseBalanceItem, WarehouseBalanceItemDetail, WarehouseCargoItem, WarehouseChiqimHistoryItem (+7 more)

### Community 7 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.12
Nodes (29): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BalansPage(), loadBalance(), loadWarehouses(), STATUS_LABELS (+21 more)

### Community 8 - "roundMoney"
Cohesion: 0.08
Nodes (28): maskTrackingCargoMoney(), CreateTrackingRequest, Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine (+20 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.05
Nodes (63): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+55 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.05
Nodes (124): AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource(), ledgerTypeLabel() (+116 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (124): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+116 more)

### Community 12 - "ref_react_router_dom"
Cohesion: 0.11
Nodes (40): KirimAcceptDialog(), QTY_FIELDS, useAuth(), AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BalansPage() (+32 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.05
Nodes (38): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom (+30 more)

### Community 14 - "frontend — копия/src/pages/KirimZayavkaDetailPage.jsx"
Cohesion: 0.24
Nodes (11): Modal(), IchkiKirimPage(), loadWarehouses(), KirimZayavkaDetailPage(), acceptWarehouseKirim(), acceptWarehouseTransferKirim(), fetchPendingWarehouseTransfers(), fetchWarehouseZayavkaKirim() (+3 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.12
Nodes (38): CargoItemsEditor(), FinalStatusCell(), ReceiversPage(), init(), RegionsPage(), init(), SuppliersPage(), init() (+30 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.12
Nodes (42): CargoItemsEditor(), ConfirmDialog(), useToast(), UserDetailPage(), loadData(), initialForm, ZayavkaCreatePage(), loadLookups() (+34 more)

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
Cohesion: 0.10
Nodes (62): InlineCreateCard(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), ChinaTruckSettingsPage(), load(), MeasurementUnitsPage() (+54 more)

### Community 22 - "seed_demo.py"
Cohesion: 0.14
Nodes (9): call(), client_debt_phase(), day(), ensure_named(), login(), main(), money(), print_dashboard() (+1 more)

### Community 23 - "protocol.go"
Cohesion: 0.12
Nodes (22): gpsTCPSink, deviceTime(), toDeviceStatus(), Ack(), AlarmName(), completeFrame(), CRC16(), encode() (+14 more)

### Community 24 - "ref_react"
Cohesion: 0.07
Nodes (54): buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), LoadCargoTable(), CapacityRow(), formatNum(), TruckCapacityMeter() (+46 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "Store"
Cohesion: 0.33
Nodes (4): All(), Apply(), Store, RouteComment

### Community 27 - "database/sql.Tx"
Cohesion: 0.10
Nodes (21): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, lockAgentTx(), ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx() (+13 more)

### Community 28 - "Info"
Cohesion: 0.16
Nodes (5): ServerModel, ServerModel, isPasswordTooShort(), Info(), Warn()

### Community 29 - "Repo"
Cohesion: 0.08
Nodes (33): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableItem, CashPayableResponse, CashReceiverParty, PartyAdvanceBalance, sumAgentAdvances() (+25 more)

### Community 30 - "Repo"
Cohesion: 0.15
Nodes (10): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, resolveZayavkaVolumeM3() (+2 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.06
Nodes (41): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+33 more)

### Community 33 - "Client"
Cohesion: 0.15
Nodes (11): Client, isTokenError(), md5Hex(), New(), signature(), TestLocationsCachesTokenAndParses(), TestNotConfigured(), TestSignature() (+3 more)

### Community 34 - "frontend/src/services/api.js"
Cohesion: 0.09
Nodes (32): RFC-3339, StarRating(), STARS, EMPTY, TruckFormDialog(), CommentCell(), FILTER_KEYS, RATED_OPTIONS (+24 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.07
Nodes (54): HarajatlarCard(), LoadSummaryStrip(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load() (+46 more)

### Community 36 - "time.Time"
Cohesion: 0.12
Nodes (11): loginAttempt, parseTime(), GpsAlarm, GpsDevice, GpsDeviceStatus, GpsTcpPoint, GpsTrackPoint, Repo (+3 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "StartSrv"
Cohesion: 0.11
Nodes (17): loginLimiter, StartSrv(), maxUploadSize(), newLoginLimiter(), requestTimeout(), extractResponseError(), GinMiddleware(), isReadOnlyMethod() (+9 more)

### Community 39 - "gt06_test.go"
Cohesion: 0.31
Nodes (11): mustHex(), TestCommandEncoding(), TestCommandReply(), TestCRCAndAck(), TestFrameSplitAndGarbage(), TestParseHeartbeatAndAlarm(), TestParseLogin(), TestParsePosition() (+3 more)

### Community 40 - "EmptyState"
Cohesion: 0.13
Nodes (35): ChinaTransitPage(), AlertsCard(), FinanceCard(), HomePage(), money(), MoreLink(), PartyList(), StatLink() (+27 more)

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "agentAdvanceBalance"
Cohesion: 0.33
Nodes (4): agentAdvanceBalance(), Repo, trackingReceivedTx(), rowQuerier

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "ZayavkaDocumentsPage.jsx"
Cohesion: 0.21
Nodes (15): useSignedUploadUrls(), loadCargo(), load(), documentSections, getFileExtensionLabel(), getFileKind(), isImageFile(), isPdfFile() (+7 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.13
Nodes (21): TestUploadSignatureDependsOnPathAndExpiry(), Debug(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestFreshDatabaseMigrations(), Run(), TestMoneyPairExclusive(), setupPayFixture() (+13 more)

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

### Community 62 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.11
Nodes (28): ConfirmDialog(), UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection() (+20 more)

### Community 68 - "Repo"
Cohesion: 0.11
Nodes (19): RateTripRequest, SaveTruckRequest, Truck, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot() (+11 more)

### Community 69 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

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

### Community 79 - "Server"
Cohesion: 0.21
Nodes (3): Command(), Server, session

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.19
Nodes (13): downloadCargoTemplate(), findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, findHeaderIndex() (+5 more)

### Community 132 - "config.go"
Cohesion: 0.18
Nodes (15): main(), main(), applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors() (+7 more)

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 138 - "frontend/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.11
Nodes (31): fx(), LoadSummaryStrip(), extensionLabel(), fileName(), isImagePath(), isPdfPath(), UploadedFilesCard(), useSignedUploadUrls() (+23 more)

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "frontend/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.16
Nodes (25): Money2(), EMPTY_DATA, getTransferStatusLabel(), OVERDUE_TYPES, ZayavkaAlertsPage(), CostCells(), formatNumber(), lineHref() (+17 more)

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
- **213 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsPoint`, `ServerModel`, `ServerModel` (+208 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 364 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **64 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `parseTruckID()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsPoint` to the rest of the system?**
  _213 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.10539934448852854 - nodes in this community are weakly interconnected._
- **Why does `Run()` connect `testing.T` to `m_zayavka.go`, `context.Context`, `config.go`, `Store`, `Info`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `frontend — копия/src/services/api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05017543859649123 - nodes in this community are weakly interconnected._
- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `github.com/gin-gonic/gin.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.07751937984496124 - nodes in this community are weakly interconnected._