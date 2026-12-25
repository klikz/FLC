# Graph Report - FLC  (2026-12-25)

## Corpus Check
- 410 files · ~213,008 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .css 9, (none) 7, .bin 6)

## Summary
- 2649 nodes · 10159 edges · 153 communities (85 shown, 68 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 244 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0aa14e1d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m_zayavka.go
- GpsTestPage.jsx
- fetchWarehouses
- github.com/gin-gonic/gin.Context
- context.Context
- frontend/src/App.jsx
- Repo
- frontend — копия/src/pages/WarehouseExceptionsPage.jsx
- roundMoney
- frontend — копия/src/App.jsx
- frontend — копия/src/utils/moliya.js
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- frontend — копия/src/pages/UserDetailPage.jsx
- ref_react
- frontend — копия/src/services/api.js
- frontend/src/pages/ZayavkaDetailPage.jsx
- WarehouseException
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- Badge
- seed_demo.py
- protocol.go
- frontend/src/pages/TrackingCreatePage.jsx
- FLC deployment and operations
- config.go
- database/sql.Tx
- Info
- CashPayableDetailResponse
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- frontend — копия/src/pages/TrackingDetailPage.jsx
- Card
- frontend — копия/src/pages/TrackingCreatePage.jsx
- time.Time
- frontend — копия/package.json
- StartSrv
- TruckReportPage.jsx
- frontend/src/contexts/AuthContext.jsx
- frontend/src/components/LongTextAssist.jsx
- frontend/src/services/api.js
- ServerModel
- ListPorts
- users
- cash_movements
- testing.T
- frontend — копия/src/components/LongTextAssist.jsx
- React + Vite
- ServerModel
- trackings
- Order (Zakaz) creation process
- ServerModel
- ServerModel
- AgentLedgerEntry
- agent_ledger_entries
- cargo_unit_costs
- Configure
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- MoliyaOmborPage
- CLAUDE.md
- #root mount + /src/main.jsx module
- frontend/src/utils/cargoPricing.js
- params.go
- Repo
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- CashAmountExceedsError
- startGpsAssignmentTx
- buildSegments
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- ServerModel
- .handle
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- frontend/package.json
- .DeviceAlarm
- .AdminDashboard
- frontend/src/pages/NotFoundPage.jsx
- frontend/src/utils/zayavkaExcel.js
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- frontend/src/pages/TrackingDetailPage.jsx
- frontend/src/utils/permissionGroups.js
- frontend/src/pages/HomePage.jsx
- React + Vite
- .respondGpsTracks
- ServerModel
- ChinaTruckSettings
- Repo
- ref_vitest
- ServerModel
- ToastProvider
- .Dashboard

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
10. `ZayavkaDetailPage()` - 53 edges

## Surprising Connections (you probably didn't know these)
- `TestCommandEncoding()` --calls--> `nextFrame()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `Configure()` --calls--> `PatchServer()`  [INFERRED]
  backend/internal/neoway/modem.go → backend/internal/neoway/params.go
- `Configure()` --calls--> `ReadServer()`  [INFERRED]
  backend/internal/neoway/modem.go → backend/internal/neoway/params.go
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `summarizeCashMovements()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash.go → backend/internal/store/r_money.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (153 total, 68 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.11
Nodes (45): gpsCommandRequest, gpsEcoRequest, gpsUsbConfigureRequest, TruckTrip, TruckTripFilter, TruckTripSummary, CreateWarehouseTransferRequest, ZayavkaReportResponse (+37 more)

### Community 1 - "GpsTestPage.jsx"
Cohesion: 0.11
Nodes (31): GpsEcoDialog(), GpsUsbDialog(), BASE_LAYERS, BaseLayers(), DEFAULT_CENTER, DevicesView(), FitPoints(), FlyTo() (+23 more)

### Community 2 - "fetchWarehouses"
Cohesion: 0.12
Nodes (25): ToastContext, ToastProvider(), useToast(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT, formatDateTime() (+17 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.07
Nodes (7): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.04
Nodes (24): GpsAlarm, GpsDevice, GpsDeviceStatus, GpsTcpPoint, Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User (+16 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.08
Nodes (44): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+36 more)

### Community 6 - "Repo"
Cohesion: 0.07
Nodes (21): maskBalanceItemMoney(), maskBalanceItemsMoney(), maskCostSummary(), AcceptWarehouseChiqimRequest, Agent, CargoCostSummary, Warehouse, WarehouseBalanceItem (+13 more)

### Community 7 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.13
Nodes (28): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BalansPage(), loadBalance(), loadWarehouses(), STATUS_LABELS (+20 more)

### Community 8 - "roundMoney"
Cohesion: 0.06
Nodes (35): maskTrackingCargoMoney(), CreateTrackingRequest, Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine (+27 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.06
Nodes (57): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+49 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.06
Nodes (114): AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource(), ledgerTypeLabel() (+106 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.06
Nodes (106): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+98 more)

### Community 12 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.13
Nodes (27): UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection(), ZayavkaCargoDetailPage() (+19 more)

### Community 14 - "ref_react"
Cohesion: 0.08
Nodes (39): Modal(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime(), MetaCell() (+31 more)

### Community 15 - "frontend — копия/src/services/api.js"
Cohesion: 0.06
Nodes (62): CargoItemsEditor(), ChinaTransitPage(), load(), statusLabel(), MeasurementUnitsPage(), init(), RegionsPage(), init() (+54 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.08
Nodes (59): CargoItemsEditor(), LOCKED_EXISTING_FIELDS, ConfirmDialog(), init(), init(), init(), init(), UserDetailPage() (+51 more)

### Community 17 - "WarehouseException"
Cohesion: 0.12
Nodes (17): DashboardAlerts, DashboardFinance, DashboardParty, DashboardTruck, DashboardTrucks, DashboardWarehouses, WarehouseException, ZayavkaAlertOverdueItem (+9 more)

### Community 18 - "ServerModel"
Cohesion: 0.12
Nodes (6): defaultChiqimKinds(), defaultKirimKinds(), defaultOmborKinds(), ServerModel, parseCashFilter(), respondCashCreated()

### Community 19 - "Backend checks job (go test, vet)"
Cohesion: 0.40
Nodes (6): Backend checks job (go test, vet), CI Workflow, FLC_TEST_DATABASE_DSN, Frontend checks job (npm ci, lint, test, build), Migration integration test (internal/migrations), Postgres 16 test service (flc_test)

### Community 20 - "zayavkas"
Cohesion: 0.16
Nodes (18): zayavkas, measurement_units, zayavka_cargo_items, zayavka_vehicle_documents, warehouses, warehouse_kirim_items, warehouse_balance_items, warehouse_exceptions (+10 more)

### Community 21 - "Badge"
Cohesion: 0.09
Nodes (51): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSource() (+43 more)

### Community 22 - "seed_demo.py"
Cohesion: 0.14
Nodes (9): call(), client_debt_phase(), day(), ensure_named(), login(), main(), money(), print_dashboard() (+1 more)

### Community 23 - "protocol.go"
Cohesion: 0.13
Nodes (27): mustHex(), TestCommandReply(), TestCRCAndAck(), TestFrameSplitAndGarbage(), TestParseHeartbeatAndAlarm(), TestParseLogin(), TestParsePosition(), TestParseSouthWest() (+19 more)

### Community 24 - "frontend/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.07
Nodes (53): deviceMeta(), GpsDevicePicker(), buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), ratingMeta(), TruckPicker() (+45 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "config.go"
Cohesion: 0.14
Nodes (16): main(), applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors(), Connect() (+8 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.09
Nodes (23): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx(), Repo (+15 more)

### Community 28 - "Info"
Cohesion: 0.17
Nodes (4): ServerModel, ServerModel, isPasswordTooShort(), Info()

### Community 29 - "CashPayableDetailResponse"
Cohesion: 0.10
Nodes (23): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableDetailResponse, CashPayableZayavka, PartyAdvanceBalance, agentAdvanceBalance(), lockAgentTx() (+15 more)

### Community 30 - "Repo"
Cohesion: 0.11
Nodes (15): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaCargoItemInput, ZayavkaVehicleDocument, ZayavkaCostBreakdown, ZayavkaReportDetail (+7 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.20
Nodes (12): LoginPage, Logo(), MenuColumns(), MenuItem(), Navbar(), loadAlerts(), isSectionActive(), NAV_SECTIONS (+4 more)

### Community 33 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.10
Nodes (31): ConfirmDialog(), useSignedUploadUrls(), fileSections, getFileExtensionLabel(), isImageFile(), TrackingDetailPage(), load(), moneyLabel() (+23 more)

### Community 34 - "Card"
Cohesion: 0.16
Nodes (51): InlineCreateCard(), LoadCargoTable(), AGENT_TYPES, AgentsPage(), getAgentTypeLabel(), BalansPage(), STATUS_LABELS, ChinaTruckSettingsPage() (+43 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.09
Nodes (39): HarajatlarCard(), LoadSummaryStrip(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init() (+31 more)

### Community 36 - "time.Time"
Cohesion: 0.28
Nodes (7): gpsPoint, GpsAssignment, GpsTrackPoint, Repo, scanGpsAssignments(), parseExpectedArrivalDate(), TestParseExpectedArrivalDate()

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "StartSrv"
Cohesion: 0.09
Nodes (22): main(), StartSrv(), maxUploadSize(), requestTimeout(), Debug(), Error(), extractResponseError(), Fatal() (+14 more)

### Community 39 - "TruckReportPage.jsx"
Cohesion: 0.10
Nodes (38): RFC-3339, Money2(), StarRating(), STARS, CommentCell(), FILTER_KEYS, RATED_OPTIONS, toDateInput() (+30 more)

### Community 40 - "frontend/src/contexts/AuthContext.jsx"
Cohesion: 0.22
Nodes (10): AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser(), AdminRoute(), ProtectedRoute(), fetchProfile() (+2 more)

### Community 41 - "frontend/src/components/LongTextAssist.jsx"
Cohesion: 0.42
Nodes (7): AppLayout(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

### Community 42 - "frontend/src/services/api.js"
Cohesion: 0.12
Nodes (24): useAuth(), ToastContext, load(), IchkiKirimPage(), KirimZayavkaDetailPage(), acceptWarehouseKirim(), acceptWarehouseTransferKirim(), addWarehouseTransferExtraCost() (+16 more)

### Community 43 - "ServerModel"
Cohesion: 0.16
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "ListPorts"
Cohesion: 0.47
Nodes (4): ServerModel, isATPort(), ListPorts(), Port

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.15
Nodes (20): TestUploadSignatureDependsOnPathAndExpiry(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestFreshDatabaseMigrations(), Run(), TestMoneyPairExclusive(), splitAdvanceThenCash(), setupPayFixture() (+12 more)

### Community 48 - "frontend — копия/src/components/LongTextAssist.jsx"
Cohesion: 0.52
Nodes (6): isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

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

### Community 55 - "AgentLedgerEntry"
Cohesion: 0.16
Nodes (12): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, WarehouseLedgerEntry, Repo, summarizeAgentLedger(), TestSummarizeAgentLedger(), moneyInput() (+4 more)

### Community 56 - "agent_ledger_entries"
Cohesion: 0.29
Nodes (7): agents, agents_name_type_active_uidx, agent_ledger_agent_created_idx, agent_ledger_entries, agent_ledger_exception_charge_uidx, agent_ledger_tracking_charge_uidx, agent_ledger_type_created_idx

### Community 57 - "cargo_unit_costs"
Cohesion: 0.27
Nodes (8): cargo_unit_costs, cargo_unit_costs_agent_created_idx, cargo_unit_costs_cargo_created_idx, cargo_unit_costs_tracking_idx, china_truck_settings, agent_ledger_entries_transfer_charge_uidx, cargo_unit_costs_transfer_idx, uzbekistan_truck_settings

### Community 58 - "Configure"
Cohesion: 0.24
Nodes (7): loginAttempt, loginLimiter, newLoginLimiter(), Configure(), openModem(), modem, Result

### Community 59 - ".signUploadURL"
Cohesion: 0.31
Nodes (4): escapeUploadPath(), ServerModel, safeUploadPath(), TestSafeUploadPath()

### Community 60 - "warehouse_transfer_lines"
Cohesion: 0.33
Nodes (8): warehouse_transfer_lines, warehouse_transfer_lines_balance_idx, warehouse_transfer_lines_zayavka_idx, warehouse_transfers, warehouse_transfers_to_status_idx, warehouse_transfer_lines_balance_open_idx, warehouse_transfer_lines_cargo_idx, warehouse_transfer_lines_transfer_idx

### Community 61 - "warehouse_ledger_entries"
Cohesion: 0.33
Nodes (7): cash_movements_warehouse_created_idx, warehouse_ledger_entries, warehouse_ledger_tracking_charge_uidx, warehouse_ledger_transfer_charge_uidx, warehouse_ledger_warehouse_created_idx, warehouse_ledger_tracking_extra_uidx, warehouse_ledger_transfer_extra_uidx

### Community 62 - "MoliyaOmborPage"
Cohesion: 0.53
Nodes (5): MoliyaOmborPage(), handleVoid(), load(), refreshPayable(), fetchCashWarehousePayableItems()

### Community 65 - "frontend/src/utils/cargoPricing.js"
Cohesion: 0.67
Nodes (5): allocateAmountByCW(), buildPricedCargoLines(), computeChargeableShares(), scaleCargoLoad(), summarizeLoad()

### Community 66 - "params.go"
Cohesion: 0.23
Nodes (10): ParseServer(), PatchServer(), readField(), ReadServer(), backup(), TestParseServer(), TestPatchServerMatchesManualFile(), TestPatchServerSynthetic() (+2 more)

### Community 68 - "Repo"
Cohesion: 0.17
Nodes (11): RateTripRequest, SaveTruckRequest, Truck, Repo, isUniqueViolation(), NormalizePlateNumber(), normalizeTruckRequest(), plateKey() (+3 more)

### Community 69 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

### Community 71 - "startGpsAssignmentTx"
Cohesion: 0.17
Nodes (13): AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), endGpsAssignmentsTx(), ensureGpsDeviceTx(), startGpsAssignmentTx(), syncGpsAssignmentTx() (+5 more)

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

### Community 78 - "ServerModel"
Cohesion: 0.16
Nodes (6): ServerModel, TestGpsEcoCommand(), ServerModel, gpsEcoCommand(), validGpsCommand(), FromContext()

### Community 79 - ".handle"
Cohesion: 0.14
Nodes (6): TestCommandEncoding(), Command(), Server, L(), session, Sink

### Community 85 - "frontend/package.json"
Cohesion: 0.05
Nodes (38): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom (+30 more)

### Community 86 - ".DeviceAlarm"
Cohesion: 0.31
Nodes (5): gpsTCPSink, deviceTime(), toDeviceStatus(), AlarmName(), Repo

### Community 133 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.19
Nodes (13): findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, downloadCargoTemplate(), findHeaderIndex() (+5 more)

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 138 - "frontend/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.10
Nodes (42): KirimAcceptDialog(), QTY_FIELDS, fx(), LoadSummaryStrip(), EMPTY, TruckFormDialog(), extensionLabel(), fileName() (+34 more)

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "frontend/src/pages/HomePage.jsx"
Cohesion: 0.12
Nodes (30): CapacityRow(), formatNum(), TruckCapacityMeter(), ChinaTransitPage(), AlertsCard(), FinanceCard(), HomePage(), money() (+22 more)

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 145 - "ChinaTruckSettings"
Cohesion: 0.33
Nodes (4): CargoUnitCost, ChinaTruckSettings, UpdateChinaTruckSettingsRequest, Repo

### Community 149 - "Repo"
Cohesion: 0.10
Nodes (26): CashPayableClient, CashPayableItem, CashPayableResponse, CashReceiverParty, Repo, sumAgentPayableUnpaidTotals(), sumPayableUnpaidTotals(), sumReceiverParties() (+18 more)

### Community 160 - "ToastProvider"
Cohesion: 0.67
Nodes (3): ToastProvider(), createSafeId(), isSecureContext()

## Knowledge Gaps
- **218 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsCommandRequest`, `gpsEcoRequest`, `gpsUsbConfigureRequest` (+213 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 379 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **68 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Run()` connect `testing.T` to `m_zayavka.go`, `context.Context`, `StartSrv`, `config.go`, `Info`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsCommandRequest` to the rest of the system?**
  _218 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.10945500056889293 - nodes in this community are weakly interconnected._
- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `GpsTestPage.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11092436974789915 - nodes in this community are weakly interconnected._
- **Why does `Store` connect `config.go` to `m_zayavka.go`, `StartSrv`, `ServerModel`, `testing.T`, `.DeviceAlarm`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Should `fetchWarehouses` be split into smaller, more focused modules?**
  _Cohesion score 0.11724137931034483 - nodes in this community are weakly interconnected._