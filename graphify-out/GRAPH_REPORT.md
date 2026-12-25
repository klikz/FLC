# Graph Report - FLC  (2026-12-16)

## Corpus Check
- 410 files · ~212,054 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .css 9, (none) 7, .bin 6)

## Summary
- 2642 nodes · 10132 edges · 165 communities (96 shown, 69 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 244 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bad6f29a`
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
- Repo
- frontend — копия/src/App.jsx
- frontend — копия/src/utils/moliya.js
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- frontend — копия/src/services/api.js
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
- protocol.go
- ref_react
- FLC deployment and operations
- Run
- database/sql.Tx
- Info
- CashPayableDetailResponse
- Repo
- dev.mjs
- frontend/src/components/Navbar.jsx
- ref_vitest
- frontend/src/utils/apiMessages.js
- frontend — копия/src/pages/TrackingCreatePage.jsx
- time.Time
- frontend — копия/package.json
- Store
- frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx
- roundMoney
- dispatchWarehouseChiqimLineTx
- Button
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
- MoliyaKirimPage
- agent_ledger_entries
- cargo_unit_costs
- Configure
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- frontend — копия/src/pages/UserDetailPage.jsx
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
- formatMoneyWithCny
- devDependencies
- config.go
- frontend — копия/src/pages/TrackingDetailPage.jsx
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- scripts
- frontend/src/services/api.js
- frontend/src/utils/permissionGroups.js
- frontend/src/pages/TrackingDetailPage.jsx
- React + Vite
- .respondGpsTracks
- frontend — копия/src/pages/MoliyaOmborPage.jsx
- ChinaTruckSettings
- frontend/src/contexts/AuthContext.jsx
- frontend — копия/src/utils/utils.test.js
- .listPayableClients
- frontend/src/utils/zayavkaExcel.js
- frontend/src/components/LongTextAssist.jsx
- allocateSettleToReceivers
- frontend/src/utils/zayavkaAlerts.js
- ServerModel
- ServerModel
- ServerModel
- ToastProvider
- .Dashboard
- .UzbekistanTruckSettingsGet
- frontend/src/pages/NotFoundPage.jsx
- maskCostSummary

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
- `TestSafeUploadPath()` --calls--> `safeUploadPath()`  [INFERRED]
  backend/internal/api/static_test.go → backend/internal/api/static.go
- `TestCRCAndAck()` --calls--> `Ack()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestCommandEncoding()` --calls--> `Command()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestParseLogin()` --calls--> `ParseIMEI()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go
- `TestParsePosition()` --calls--> `ParsePosition()`  [INFERRED]
  backend/internal/gt06/gt06_test.go → backend/internal/gt06/protocol.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (165 total, 69 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.13
Nodes (32): gpsCommandRequest, gpsEcoRequest, gpsUsbConfigureRequest, CreateWarehouseTransferRequest, ZayavkaReportResponse, cashPayableItemOpen(), ledgerFK(), receiverSourceOwedSQL() (+24 more)

### Community 1 - "GpsTestPage.jsx"
Cohesion: 0.14
Nodes (26): BASE_LAYERS, BaseLayers(), DEFAULT_CENTER, DevicesView(), FitPoints(), FlyTo(), formatDate(), GpsTestPage() (+18 more)

### Community 2 - "fetchWarehouses"
Cohesion: 0.12
Nodes (25): ToastContext, ToastProvider(), useToast(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT, formatDateTime() (+17 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.09
Nodes (6): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.04
Nodes (24): GpsAlarm, GpsDevice, GpsDeviceStatus, GpsTcpPoint, Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User (+16 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.08
Nodes (45): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+37 more)

### Community 6 - "Repo"
Cohesion: 0.09
Nodes (15): maskBalanceItemMoney(), maskBalanceItemsMoney(), Agent, Warehouse, WarehouseBalanceItem, WarehouseBalanceItemDetail, WarehouseCargoItem, WarehouseChiqimHistoryItem (+7 more)

### Community 7 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.11
Nodes (33): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel() (+25 more)

### Community 8 - "Repo"
Cohesion: 0.07
Nodes (26): maskTrackingCargoMoney(), CreateTrackingRequest, Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine (+18 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.07
Nodes (44): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+36 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.14
Nodes (26): AGENT_SOURCE_SETTLE_KINDS, emptySummary, month, emptySummary, month, PartyOwedCell(), advanceUsage(), agentPaidCny() (+18 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (122): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+114 more)

### Community 12 - "frontend — копия/src/services/api.js"
Cohesion: 0.10
Nodes (22): ChinaTransitPage(), load(), statusLabel(), MeasurementUnitsPage(), init(), UsersPage(), init(), YurTypesPage() (+14 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.11
Nodes (17): axios, exceljs, oxlint, react, react-dom, react-router-dom, @types/react, @types/react-dom (+9 more)

### Community 14 - "frontend — копия/src/utils/money.js"
Cohesion: 0.14
Nodes (27): LoadSummaryStrip(), ChinaTruckSettingsPage(), load(), IchkiKirimPage(), isImagePath(), TransferDetailPage(), load(), UsdCurrencyPage() (+19 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.11
Nodes (40): CargoItemsEditor(), RegionsPage(), init(), SuppliersPage(), init(), initialForm, ZayavkaCreatePage(), loadLookups() (+32 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.06
Nodes (74): CargoItemsEditor(), fx(), LoadSummaryStrip(), Money2(), ChinaTruckSettingsPage(), load(), init(), init() (+66 more)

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

### Community 21 - "Card"
Cohesion: 0.09
Nodes (93): InlineCreateCard(), AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), AGENT_TYPES, AgentsPage(), getAgentTypeLabel() (+85 more)

### Community 22 - "seed_demo.py"
Cohesion: 0.14
Nodes (9): call(), client_debt_phase(), day(), ensure_named(), login(), main(), money(), print_dashboard() (+1 more)

### Community 23 - "protocol.go"
Cohesion: 0.13
Nodes (19): gpsTCPSink, deviceTime(), toDeviceStatus(), Ack(), AlarmName(), completeFrame(), CRC16(), encode() (+11 more)

### Community 24 - "ref_react"
Cohesion: 0.06
Nodes (60): deviceMeta(), GpsDevicePicker(), buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), LoadCargoTable(), CapacityRow() (+52 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "Run"
Cohesion: 0.18
Nodes (15): main(), main(), Connect(), Init(), TestFreshDatabaseMigrations(), Run(), All(), Apply() (+7 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.09
Nodes (24): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx(), Repo (+16 more)

### Community 28 - "Info"
Cohesion: 0.10
Nodes (13): ServerModel, ServerModel, isPasswordTooShort(), Debug(), Error(), extractResponseError(), Fatal(), GinMiddleware() (+5 more)

### Community 29 - "CashPayableDetailResponse"
Cohesion: 0.08
Nodes (32): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableDetailResponse, CashPayableItem, CashPayableResponse, CashPayableZayavka, CashReceiverParty (+24 more)

### Community 30 - "Repo"
Cohesion: 0.14
Nodes (11): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, parseCargoReadyAt() (+3 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.25
Nodes (10): Logo(), MenuColumns(), MenuItem(), Navbar(), loadAlerts(), isSectionActive(), NAV_SECTIONS, currentTheme() (+2 more)

### Community 33 - "ref_vitest"
Cohesion: 0.18
Nodes (11): HScrollList(), getVirtualRange(), FILTERS, TrackingListPage(), init(), zayavkaLabel(), fetchTrackings(), getArrivalStatus() (+3 more)

### Community 34 - "frontend/src/utils/apiMessages.js"
Cohesion: 0.47
Nodes (5): errorMessages, getErrorMessage(), getSuccessMessage(), successMessages, translateMessage()

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.09
Nodes (37): ConfirmDialog(), HarajatlarCard(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init() (+29 more)

### Community 36 - "time.Time"
Cohesion: 0.28
Nodes (7): gpsPoint, GpsAssignment, GpsTrackPoint, Repo, scanGpsAssignments(), parseExpectedArrivalDate(), TestParseExpectedArrivalDate()

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "Store"
Cohesion: 0.14
Nodes (12): StartSrv(), maxUploadSize(), requestTimeout(), L(), ParsedToken, Store, fmtAny(), Utils (+4 more)

### Community 39 - "frontend — копия/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.21
Nodes (28): AdvanceUsageNote(), MoneyPairInputs(), canPayClientSource(), ledgerTypeLabel(), MoliyaChiqimDetailPage(), handleClientPay(), handlePay(), handleVoid() (+20 more)

### Community 40 - "roundMoney"
Cohesion: 0.07
Nodes (36): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, PartyAdvanceBalance, WarehouseLedgerEntry, ZayavkaCostBreakdown, ZayavkaReportDetail, ZayavkaReportFilter (+28 more)

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "Button"
Cohesion: 0.12
Nodes (37): ConfirmDialog(), GpsEcoDialog(), GpsUsbDialog(), KirimAcceptDialog(), QTY_FIELDS, useAuth(), IchkiKirimPage(), KirimZayavkaDetailPage() (+29 more)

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
Cohesion: 0.14
Nodes (23): mustHex(), TestCommandEncoding(), TestCommandReply(), TestCRCAndAck(), TestFrameSplitAndGarbage(), TestParseHeartbeatAndAlarm(), TestParseLogin(), TestParsePosition() (+15 more)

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

### Community 55 - "MoliyaKirimPage"
Cohesion: 0.17
Nodes (26): canPayClientRow(), clientPayLimit(), openClientPay(), openPay(), MoliyaKirimPage(), applyReceiverUnpaid(), handleCreate(), handleVoid() (+18 more)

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
Cohesion: 0.36
Nodes (3): escapeUploadPath(), ServerModel, safeUploadPath()

### Community 60 - "warehouse_transfer_lines"
Cohesion: 0.33
Nodes (8): warehouse_transfer_lines, warehouse_transfer_lines_balance_idx, warehouse_transfer_lines_zayavka_idx, warehouse_transfers, warehouse_transfers_to_status_idx, warehouse_transfer_lines_balance_open_idx, warehouse_transfer_lines_cargo_idx, warehouse_transfer_lines_transfer_idx

### Community 61 - "warehouse_ledger_entries"
Cohesion: 0.33
Nodes (7): cash_movements_warehouse_created_idx, warehouse_ledger_entries, warehouse_ledger_tracking_charge_uidx, warehouse_ledger_transfer_charge_uidx, warehouse_ledger_warehouse_created_idx, warehouse_ledger_tracking_extra_uidx, warehouse_ledger_transfer_extra_uidx

### Community 62 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.16
Nodes (23): UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection(), ZayavkaCargoDetailPage() (+15 more)

### Community 65 - "frontend/src/utils/cargoPricing.js"
Cohesion: 0.61
Nodes (6): allocateAmountByCW(), buildPricedCargoLines(), computeChargeableShares(), scaleCargoLoad(), summarizeLoad(), roundMoney()

### Community 66 - "params.go"
Cohesion: 0.14
Nodes (14): ServerModel, isATPort(), ListPorts(), ParseServer(), PatchServer(), readField(), ReadServer(), backup() (+6 more)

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
Cohesion: 0.14
Nodes (7): Command(), ParseCommandReply(), ParseIMEI(), Server, Packet, session, Sink

### Community 85 - "dependencies"
Cohesion: 0.25
Nodes (8): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom

### Community 86 - "formatMoneyWithCny"
Cohesion: 0.19
Nodes (17): AccountCard(), MoliyaMovementsTable(), ReceiverAccountPanel(), FinalStatusCell(), ReceiversPage(), init(), moneyLabel(), deleteReceiver() (+9 more)

### Community 131 - "devDependencies"
Cohesion: 0.29
Nodes (7): devDependencies, oxlint, @types/react, @types/react-dom, vite, @vitejs/plugin-react, vitest

### Community 132 - "config.go"
Cohesion: 0.21
Nodes (12): TestSafeUploadPath(), TestUploadSignatureDependsOnPathAndExpiry(), applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors() (+4 more)

### Community 133 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.16
Nodes (17): Modal(), KirimZayavkaDetailPage(), fileSections, getFileExtensionLabel(), isImageFile(), TrackingDetailPage(), load(), acceptWarehouseKirim() (+9 more)

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 137 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, test

### Community 138 - "frontend/src/services/api.js"
Cohesion: 0.10
Nodes (29): RFC-3339, StarRating(), STARS, EMPTY, TruckFormDialog(), useSignedUploadUrls(), CommentCell(), FILTER_KEYS (+21 more)

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "frontend/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.11
Nodes (33): extensionLabel(), fileName(), isImagePath(), isPdfPath(), UploadedFilesCard(), AlertsCard(), FinanceCard(), HomePage() (+25 more)

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

### Community 144 - "frontend — копия/src/pages/MoliyaOmborPage.jsx"
Cohesion: 0.17
Nodes (18): MoliyaSummary(), MoliyaChiqimPage(), handleVoid(), load(), loadPayable(), refreshPayable(), emptySummary, MoliyaOmborPage() (+10 more)

### Community 145 - "ChinaTruckSettings"
Cohesion: 0.33
Nodes (4): CargoUnitCost, ChinaTruckSettings, UpdateChinaTruckSettingsRequest, Repo

### Community 146 - "frontend/src/contexts/AuthContext.jsx"
Cohesion: 0.22
Nodes (10): AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser(), AdminRoute(), ProtectedRoute(), fetchProfile() (+2 more)

### Community 148 - "frontend — копия/src/utils/utils.test.js"
Cohesion: 0.27
Nodes (9): ZayavkaListPage(), init(), fetchActiveZayavkas(), errorMessages, getErrorMessage(), getSuccessMessage(), successMessages, translateMessage() (+1 more)

### Community 149 - ".listPayableClients"
Cohesion: 0.22
Nodes (9): CashPayableClient, applyPayableSideAmounts(), Repo, normalizeSettleSide(), settlementKindFilter(), settleSideAllowsAgent(), settleSideAllowsWarehouse(), splitSourceShare() (+1 more)

### Community 151 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.31
Nodes (7): downloadCargoTemplate(), findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS

### Community 154 - "frontend/src/components/LongTextAssist.jsx"
Cohesion: 0.42
Nodes (7): AppLayout(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

### Community 155 - "allocateSettleToReceivers"
Cohesion: 0.29
Nodes (8): TestAllocateSettleToReceiversBySideShare(), allocateAdvanceToUnpaid(), allocateSettleToReceivers(), TestAllocateAdvanceToUnpaid(), TestAllocateSettleToReceivers(), advanceApplyAllocation, unpaidCashSource, unpaidReceiver

### Community 156 - "frontend/src/utils/zayavkaAlerts.js"
Cohesion: 0.46
Nodes (6): ALERT_FILTERS, getEmptyAlertMessage(), getExceptionWarehouseLink(), getOverdueActionLink(), shouldShowExceptionsSection(), shouldShowOverdueSection()

### Community 160 - "ToastProvider"
Cohesion: 0.67
Nodes (3): ToastProvider(), createSafeId(), isSecureContext()

## Knowledge Gaps
- **217 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsCommandRequest`, `gpsEcoRequest`, `gpsUsbConfigureRequest` (+212 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 378 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **69 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Store` connect `Store` to `m_zayavka.go`, `Run`, `ServerModel`, `protocol.go`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsCommandRequest` to the rest of the system?**
  _217 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.12730205672805484 - nodes in this community are weakly interconnected._
- **Why does `leaflet` connect `frontend/package.json` to `GpsTestPage.jsx`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `GpsTestPage.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13756613756613756 - nodes in this community are weakly interconnected._
- **Why does `react-leaflet` connect `frontend/package.json` to `GpsTestPage.jsx`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `fetchWarehouses` be split into smaller, more focused modules?**
  _Cohesion score 0.11724137931034483 - nodes in this community are weakly interconnected._