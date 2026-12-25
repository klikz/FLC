# Graph Report - FLC  (2026-12-25)

## Corpus Check
- 410 files · ~212,054 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .css 9, (none) 7, .bin 6)

## Summary
- 2643 nodes · 10111 edges · 159 communities (91 shown, 68 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 244 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0aa14e1d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m_zayavka.go
- GpsTestPage.jsx
- frontend — копия/src/pages/UserDetailPage.jsx
- github.com/gin-gonic/gin.Context
- context.Context
- frontend/src/App.jsx
- Repo
- frontend — копия/src/pages/WarehouseExceptionsPage.jsx
- Repo
- frontend — копия/src/App.jsx
- frontend — копия/src/utils/moliya.js
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- frontend — копия/src/services/api.js
- frontend/package.json
- frontend — копия/src/pages/TrackingDetailPage.jsx
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- DashboardAlerts
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- Card
- seed_demo.py
- protocol.go
- frontend/src/pages/TrackingCreatePage.jsx
- FLC deployment and operations
- Store
- database/sql.Tx
- Info
- CashPayableDetailResponse
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- vitest
- Button
- frontend — копия/src/pages/TrackingCreatePage.jsx
- time.Time
- frontend — копия/package.json
- StartSrv
- frontend — копия/src/utils/money.js
- roundMoney
- dispatchWarehouseChiqimLineTx
- react-router-dom
- ServerModel
- ZayavkaDocumentsPage.jsx
- users
- cash_movements
- testing.T
- frontend — копия/src/contexts/AuthContext.jsx
- React + Vite
- ServerModel
- trackings
- Order (Zakaz) creation process
- ServerModel
- ServerModel
- AgentLedgerEntry
- agent_ledger_entries
- cargo_unit_costs
- modem.go
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- .listOverdueArrivals
- CLAUDE.md
- #root mount + /src/main.jsx module
- frontend/src/utils/cargoPricing.js
- params.go
- Repo
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- CashAmountExceedsError
- markTripArrivedTx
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
- dependencies
- .DeviceAlarm
- devDependencies
- config.go
- frontend — копия/src/utils/zayavkaExcel.js
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- scripts
- frontend/src/services/api.js
- frontend/src/utils/permissionGroups.js
- frontend/src/pages/TrackingDetailPage.jsx
- .UpdateUzbekistanTruckSettings
- React + Vite
- .respondGpsTracks
- ServerModel
- ChinaTruckSettings
- .listPayableClients
- frontend/src/utils/zayavkaExcel.js
- frontend/src/utils/zayavkaAlerts.js
- ServerModel
- ServerModel
- createSafeId
- .Dashboard
- .UzbekistanTruckSettingsGet

## God Nodes (most connected - your core abstractions)
1. `react` - 119 edges
2. `Card()` - 106 edges
3. `Page()` - 90 edges
4. `PageHeader()` - 89 edges
5. `Skeleton()` - 87 edges
6. `EmptyState()` - 86 edges
7. `react-router-dom` - 83 edges
8. `Button()` - 82 edges
9. `Field()` - 72 edges
10. `roundMoney()` - 56 edges

## Surprising Connections (you probably didn't know these)
- `TestCommandEncoding()` --calls--> `Command()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestParseLogin()` --calls--> `ParseIMEI()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestCommandReply()` --calls--> `ParseCommandReply()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `Configure()` --calls--> `PatchServer()`  [INFERRED]
  backend/internal/neoway/modem.go → backend/internal/neoway/params.go
- `Configure()` --calls--> `ReadServer()`  [INFERRED]
  backend/internal/neoway/modem.go → backend/internal/neoway/params.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (159 total, 68 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.12
Nodes (47): gpsCommandRequest, gpsEcoRequest, gpsUsbConfigureRequest, CreateWarehouseTransferRequest, ZayavkaReportResponse, cashPayableItemOpen(), ledgerFK(), receiverSourceOwedSQL() (+39 more)

### Community 1 - "GpsTestPage.jsx"
Cohesion: 0.14
Nodes (26): BASE_LAYERS, BaseLayers(), DEFAULT_CENTER, DevicesView(), FitPoints(), FlyTo(), formatDate(), GpsTestPage() (+18 more)

### Community 2 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.12
Nodes (26): ToastContext, ToastProvider(), useToast(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT, formatDateTime() (+18 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.08
Nodes (7): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, maskCostSummary()

### Community 4 - "context.Context"
Cohesion: 0.05
Nodes (14): GpsAlarm, GpsDevice, GpsDeviceStatus, GpsTcpPoint, Permission, User, Repo, Repo (+6 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.08
Nodes (47): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+39 more)

### Community 6 - "Repo"
Cohesion: 0.08
Nodes (18): maskBalanceItemMoney(), maskBalanceItemsMoney(), Agent, Warehouse, WarehouseBalanceItem, WarehouseBalanceItemDetail, WarehouseCargoItem, WarehouseChiqimHistoryItem (+10 more)

### Community 7 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.10
Nodes (37): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel() (+29 more)

### Community 8 - "Repo"
Cohesion: 0.07
Nodes (26): maskTrackingCargoMoney(), CreateTrackingRequest, Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine (+18 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.07
Nodes (44): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+36 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.05
Nodes (119): AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource(), ledgerTypeLabel() (+111 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (123): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+115 more)

### Community 12 - "frontend — копия/src/services/api.js"
Cohesion: 0.08
Nodes (32): loadWarehouses(), ChinaTransitPage(), load(), statusLabel(), KirimCreatePage(), loadCargo(), loadWarehouses(), UsersPage() (+24 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.15
Nodes (12): name, private, type, version, axios, leaflet, oxlint, react-leaflet (+4 more)

### Community 14 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.10
Nodes (34): LoadSummaryStrip(), Modal(), useSignedUploadUrls(), IchkiKirimPage(), loadWarehouses(), KirimZayavkaDetailPage(), fileSections, getFileExtensionLabel() (+26 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.09
Nodes (45): CargoItemsEditor(), MeasurementUnitsPage(), init(), RegionsPage(), init(), SuppliersPage(), init(), YurTypesPage() (+37 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.09
Nodes (44): CargoItemsEditor(), init(), init(), init(), loadCargo(), init(), initialForm, ZayavkaCreatePage() (+36 more)

### Community 17 - "DashboardAlerts"
Cohesion: 0.13
Nodes (12): DashboardAlerts, DashboardFinance, DashboardParty, DashboardTruck, DashboardTrucks, DashboardWarehouses, Repo, positiveMoney() (+4 more)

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
Cohesion: 0.09
Nodes (89): LoadCargoTable(), AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load() (+81 more)

### Community 22 - "seed_demo.py"
Cohesion: 0.14
Nodes (9): call(), client_debt_phase(), day(), ensure_named(), login(), main(), money(), print_dashboard() (+1 more)

### Community 23 - "protocol.go"
Cohesion: 0.14
Nodes (25): mustHex(), TestCommandEncoding(), TestCommandReply(), TestCRCAndAck(), TestFrameSplitAndGarbage(), TestParseHeartbeatAndAlarm(), TestParseLogin(), TestParsePosition() (+17 more)

### Community 24 - "frontend/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.07
Nodes (51): deviceMeta(), GpsDevicePicker(), buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), fx(), LoadSummaryStrip() (+43 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "Store"
Cohesion: 0.27
Nodes (6): main(), Connect(), All(), Apply(), Store, RouteComment

### Community 27 - "database/sql.Tx"
Cohesion: 0.10
Nodes (19): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx(), Repo (+11 more)

### Community 28 - "Info"
Cohesion: 0.16
Nodes (5): ServerModel, ServerModel, isPasswordTooShort(), Info(), Warn()

### Community 29 - "CashPayableDetailResponse"
Cohesion: 0.07
Nodes (35): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableDetailResponse, CashPayableItem, CashPayableResponse, CashPayableZayavka, CashReceiverParty (+27 more)

### Community 30 - "Repo"
Cohesion: 0.16
Nodes (9): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaVehicleDocument, ensurePartnerID(), Repo, parseCargoReadyAt(), resolveZayavkaVolumeM3() (+1 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.15
Nodes (18): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+10 more)

### Community 33 - "vitest"
Cohesion: 0.26
Nodes (10): FILTERS, TrackingListPage(), init(), zayavkaLabel(), fetchTrackings(), getArrivalStatus(), parseDay(), now (+2 more)

### Community 34 - "Button"
Cohesion: 0.09
Nodes (41): ConfirmDialog(), GpsEcoDialog(), GpsUsbDialog(), InlineCreateCard(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel() (+33 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.09
Nodes (34): ConfirmDialog(), HarajatlarCard(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init() (+26 more)

### Community 36 - "time.Time"
Cohesion: 0.25
Nodes (8): gpsPoint, parseTime(), GpsAssignment, GpsTrackPoint, Repo, scanGpsAssignments(), parseExpectedArrivalDate(), TestParseExpectedArrivalDate()

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "StartSrv"
Cohesion: 0.11
Nodes (17): main(), StartSrv(), maxUploadSize(), requestTimeout(), Debug(), Error(), extractResponseError(), Fatal() (+9 more)

### Community 39 - "frontend — копия/src/utils/money.js"
Cohesion: 0.21
Nodes (17): ChinaTruckSettingsPage(), load(), UsdCurrencyPage(), load(), fetchChinaTruckSettings(), updateChinaTruckSettings(), allocateAmountByCW(), buildPricedCargoLines() (+9 more)

### Community 40 - "roundMoney"
Cohesion: 0.10
Nodes (24): WarehouseLedgerEntry, ZayavkaCostBreakdown, ZayavkaReportDetail, ZayavkaReportFilter, clampSettle(), exclusiveCurrencyAmounts(), ledgerBudget(), receiverOwed() (+16 more)

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "react-router-dom"
Cohesion: 0.13
Nodes (27): KirimAcceptDialog(), QTY_FIELDS, AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser(), useAuth() (+19 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "ZayavkaDocumentsPage.jsx"
Cohesion: 0.25
Nodes (13): loadCargo(), load(), documentSections, getFileExtensionLabel(), getFileKind(), isImageFile(), isPdfFile(), ZayavkaDocumentsPage() (+5 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.10
Nodes (28): TestSafeUploadPath(), TestUploadSignatureDependsOnPathAndExpiry(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestFreshDatabaseMigrations(), Run(), TestMoneyPairExclusive(), setupPayFixture() (+20 more)

### Community 48 - "frontend — копия/src/contexts/AuthContext.jsx"
Cohesion: 0.15
Nodes (19): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+11 more)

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
Cohesion: 0.27
Nodes (7): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, Repo, summarizeAgentLedger(), TestSummarizeAgentLedger(), AgentLedgerFilter

### Community 56 - "agent_ledger_entries"
Cohesion: 0.29
Nodes (7): agents, agents_name_type_active_uidx, agent_ledger_agent_created_idx, agent_ledger_entries, agent_ledger_exception_charge_uidx, agent_ledger_tracking_charge_uidx, agent_ledger_type_created_idx

### Community 57 - "cargo_unit_costs"
Cohesion: 0.27
Nodes (8): cargo_unit_costs, cargo_unit_costs_agent_created_idx, cargo_unit_costs_cargo_created_idx, cargo_unit_costs_tracking_idx, china_truck_settings, agent_ledger_entries_transfer_charge_uidx, cargo_unit_costs_transfer_idx, uzbekistan_truck_settings

### Community 58 - "modem.go"
Cohesion: 0.12
Nodes (11): loginAttempt, loginLimiter, ServerModel, newLoginLimiter(), Configure(), isATPort(), ListPorts(), openModem() (+3 more)

### Community 59 - ".signUploadURL"
Cohesion: 0.36
Nodes (3): escapeUploadPath(), ServerModel, safeUploadPath()

### Community 60 - "warehouse_transfer_lines"
Cohesion: 0.33
Nodes (8): warehouse_transfer_lines, warehouse_transfer_lines_balance_idx, warehouse_transfer_lines_zayavka_idx, warehouse_transfers, warehouse_transfers_to_status_idx, warehouse_transfer_lines_balance_open_idx, warehouse_transfer_lines_cargo_idx, warehouse_transfer_lines_transfer_idx

### Community 61 - "warehouse_ledger_entries"
Cohesion: 0.33
Nodes (7): cash_movements_warehouse_created_idx, warehouse_ledger_entries, warehouse_ledger_tracking_charge_uidx, warehouse_ledger_transfer_charge_uidx, warehouse_ledger_warehouse_created_idx, warehouse_ledger_tracking_extra_uidx, warehouse_ledger_transfer_extra_uidx

### Community 62 - ".listOverdueArrivals"
Cohesion: 0.36
Nodes (5): WarehouseException, ZayavkaAlertOverdueItem, ZayavkaAlertsResponse, Repo, ZayavkaAlertsSummary

### Community 65 - "frontend/src/utils/cargoPricing.js"
Cohesion: 0.61
Nodes (6): allocateAmountByCW(), buildPricedCargoLines(), computeChargeableShares(), scaleCargoLoad(), summarizeLoad(), roundMoney()

### Community 66 - "params.go"
Cohesion: 0.24
Nodes (10): ParseServer(), PatchServer(), readField(), ReadServer(), backup(), TestParseServer(), TestPatchServerMatchesManualFile(), TestPatchServerSynthetic() (+2 more)

### Community 68 - "Repo"
Cohesion: 0.15
Nodes (14): SaveTruckRequest, Truck, TruckTrip, TruckTripFilter, TruckTripSummary, buildTruckTripsQuery(), Repo, isUniqueViolation() (+6 more)

### Community 69 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

### Community 71 - "markTripArrivedTx"
Cohesion: 0.16
Nodes (11): RateTripRequest, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), endGpsAssignmentsTx(), moneySnapshot(), markTripArrivedTx() (+3 more)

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
Cohesion: 0.13
Nodes (7): Command(), ParseCommandReply(), ParseIMEI(), Server, L(), session, Sink

### Community 85 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom

### Community 86 - ".DeviceAlarm"
Cohesion: 0.31
Nodes (5): gpsTCPSink, deviceTime(), toDeviceStatus(), AlarmName(), Repo

### Community 131 - "devDependencies"
Cohesion: 0.29
Nodes (7): devDependencies, oxlint, @types/react, @types/react-dom, vite, @vitejs/plugin-react, vitest

### Community 132 - "config.go"
Cohesion: 0.29
Nodes (10): applyEnvironment(), Config, Load(), TestLoad(), TestLoadErrors(), DatabaseConfig, GPSConfig, JWTConfig (+2 more)

### Community 133 - "frontend — копия/src/utils/zayavkaExcel.js"
Cohesion: 0.39
Nodes (6): findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 137 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, test

### Community 138 - "frontend/src/services/api.js"
Cohesion: 0.06
Nodes (57): RFC-3339, StarRating(), STARS, EMPTY, TruckFormDialog(), ratingMeta(), TruckPicker(), ToastContext (+49 more)

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "frontend/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.11
Nodes (34): extensionLabel(), fileName(), isImagePath(), isPdfPath(), UploadedFilesCard(), AlertsCard(), FinanceCard(), HomePage() (+26 more)

### Community 141 - ".UpdateUzbekistanTruckSettings"
Cohesion: 0.40
Nodes (3): UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, Repo

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 145 - "ChinaTruckSettings"
Cohesion: 0.33
Nodes (4): CargoUnitCost, ChinaTruckSettings, UpdateChinaTruckSettingsRequest, Repo

### Community 149 - ".listPayableClients"
Cohesion: 0.15
Nodes (13): CashPayableClient, applyPayableSideAmounts(), computeReceiverPosition(), Repo, normalizeSettleSide(), settlementKindFilter(), settleSideAllowsAgent(), settleSideAllowsWarehouse() (+5 more)

### Community 151 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.36
Nodes (8): downloadCargoTemplate(), findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, exceljs

### Community 156 - "frontend/src/utils/zayavkaAlerts.js"
Cohesion: 0.26
Nodes (8): HScrollList(), getVirtualRange(), ALERT_FILTERS, getEmptyAlertMessage(), getExceptionWarehouseLink(), getOverdueActionLink(), shouldShowExceptionsSection(), shouldShowOverdueSection()

## Knowledge Gaps
- **216 isolated node(s):** `graphify`, `logistics-backend`, `ServerModel`, `gpsCommandRequest`, `gpsEcoRequest` (+211 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 385 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **68 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `frontend/src/services/api.js` to `GpsTestPage.jsx`, `frontend — копия/src/pages/UserDetailPage.jsx`, `frontend/src/App.jsx`, `frontend — копия/src/pages/WarehouseExceptionsPage.jsx`, `frontend — копия/src/App.jsx`, `frontend — копия/src/utils/moliya.js`, `frontend/src/pages/MoliyaChiqimDetailPage.jsx`, `frontend/src/pages/TrackingDetailPage.jsx`, `frontend/package.json`, `frontend — копия/src/pages/TrackingDetailPage.jsx`, `frontend — копия/src/services/api.js`, `frontend/src/pages/ZayavkaDetailPage.jsx`, `frontend — копия/src/pages/ZayavkaCreatePage.jsx`, `Card`, `frontend/src/pages/TrackingCreatePage.jsx`, `frontend/src/utils/zayavkaAlerts.js`, `frontend/src/components/Navbar.jsx`, `vitest`, `Button`, `frontend — копия/src/pages/TrackingCreatePage.jsx`, `frontend — копия/src/utils/money.js`, `react-router-dom`, `ZayavkaDocumentsPage.jsx`, `frontend — копия/src/contexts/AuthContext.jsx`, `frontend — копия/src/pages/ZayavkaAlertsPage.jsx`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **What connects `graphify`, `logistics-backend`, `ServerModel` to the rest of the system?**
  _216 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.11639042357274401 - nodes in this community are weakly interconnected._
- **Why does `react-router-dom` connect `react-router-dom` to `GpsTestPage.jsx`, `frontend — копия/src/pages/UserDetailPage.jsx`, `frontend/src/App.jsx`, `frontend — копия/src/pages/WarehouseExceptionsPage.jsx`, `frontend — копия/src/App.jsx`, `frontend/src/services/api.js`, `frontend/src/pages/MoliyaChiqimDetailPage.jsx`, `frontend/src/pages/TrackingDetailPage.jsx`, `frontend/package.json`, `frontend — копия/src/utils/moliya.js`, `frontend — копия/src/services/api.js`, `frontend/src/pages/ZayavkaDetailPage.jsx`, `frontend — копия/src/pages/TrackingDetailPage.jsx`, `frontend — копия/src/pages/ZayavkaCreatePage.jsx`, `Card`, `frontend/src/pages/TrackingCreatePage.jsx`, `frontend/src/components/Navbar.jsx`, `vitest`, `Button`, `frontend — копия/src/pages/TrackingCreatePage.jsx`, `frontend — копия/src/utils/money.js`, `ZayavkaDocumentsPage.jsx`, `frontend — копия/src/contexts/AuthContext.jsx`, `frontend — копия/src/pages/ZayavkaAlertsPage.jsx`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `GpsTestPage.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13756613756613756 - nodes in this community are weakly interconnected._
- **Why does `MoliyaChiqimDetailPage()` connect `frontend/src/pages/MoliyaChiqimDetailPage.jsx` to `Button`, `frontend/src/pages/TrackingDetailPage.jsx`, `Card`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Should `frontend — копия/src/pages/UserDetailPage.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11827956989247312 - nodes in this community are weakly interconnected._