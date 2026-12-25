# Graph Report - FLC  (2026-11-06)

## Corpus Check
- 381 files · ~191,223 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 8, (none) 7, .work 1)

## Summary
- 2405 nodes · 9013 edges · 136 communities (77 shown, 59 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 197 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bad6f29a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m_zayavka.go
- Plate
- frontend — копия/src/services/api.js
- github.com/gin-gonic/gin.Context
- context.Context
- frontend/src/App.jsx
- Repo
- frontend — копия/src/pages/ChiqimCreatePage.jsx
- roundMoney
- frontend — копия/src/App.jsx
- frontend — копия/src/utils/moliya.js
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- frontend/src/services/api.js
- frontend/package.json
- formatMoneyWithCny
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- .listPayableClients
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- Page
- Skeleton
- ref_react_router_dom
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
- frontend/src/pages/ZayavkaListPage.jsx
- frontend — копия/src/pages/TrackingCreatePage.jsx
- frontend — копия/src/pages/UserDetailPage.jsx
- frontend — копия/package.json
- allocateSettleToReceivers
- ServerModel
- validateAndParseArrivalDates
- dispatchWarehouseChiqimLineTx
- frontend/src/pages/ZayavkaAlertsPage.jsx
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
- CLAUDE.md
- #root mount + /src/main.jsx module
- frontend — копия/src/pages/WarehouseExceptionsPage.jsx
- Repo
- ChinaTruckSettings
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- frontend/src/utils/zayavkaExcel.js
- index.js
- config.go
- StartSrv
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- main
- frontend/src/utils/permissionGroups.js
- Field
- React + Vite
- ServerModel
- ServerModel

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
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `summarizeCashMovements()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash.go → backend/internal/store/r_money.go
- `agentAdvanceBalance()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_agent_advance.go → backend/internal/store/r_money.go
- `sumAgentAdvances()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_agent_advance.go → backend/internal/store/r_money.go
- `sumPayableUnpaidTotals()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_list.go → backend/internal/store/r_money.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (136 total, 59 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.10
Nodes (40): gpsPoint, CreateTrackingRequest, TruckTrip, TruckTripFilter, TruckTripSummary, CreateWarehouseTransferRequest, ZayavkaReportResponse, cashPayableItemOpen() (+32 more)

### Community 1 - "Plate"
Cohesion: 0.13
Nodes (24): ChinaTransitPage(), BASE_LAYERS, DEFAULT_CENTER, FitBounds(), GpsTestPage(), markerIcon, readSavedLayer(), RememberLayer() (+16 more)

### Community 2 - "frontend — копия/src/services/api.js"
Cohesion: 0.05
Nodes (47): AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), ChinaTransitPage(), load(), statusLabel(), KirimCreatePage() (+39 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.08
Nodes (7): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.05
Nodes (19): Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User, UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, MeasurementUnit, Receiver (+11 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.05
Nodes (60): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+52 more)

### Community 6 - "Repo"
Cohesion: 0.07
Nodes (22): maskBalanceItemMoney(), maskBalanceItemsMoney(), maskCostSummary(), WarehouseException, ZayavkaAlertOverdueItem, ZayavkaAlertsResponse, Agent, CargoCostSummary (+14 more)

### Community 7 - "frontend — копия/src/pages/ChiqimCreatePage.jsx"
Cohesion: 0.21
Nodes (13): ToastContext, ToastProvider(), useToast(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT, formatDateTime() (+5 more)

### Community 8 - "roundMoney"
Cohesion: 0.06
Nodes (33): maskTrackingCargoMoney(), Tracking, TrackingCargoItem, TrackingExtraCostEntry, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine, ZayavkaCostBreakdown (+25 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.05
Nodes (66): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+58 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.06
Nodes (108): AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource(), ledgerTypeLabel() (+100 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (126): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+118 more)

### Community 12 - "frontend/src/services/api.js"
Cohesion: 0.10
Nodes (31): RFC-3339, StarRating(), STARS, EMPTY, TruckFormDialog(), useSignedUploadUrls(), CommentCell(), FILTER_KEYS (+23 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.05
Nodes (38): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom (+30 more)

### Community 14 - "formatMoneyWithCny"
Cohesion: 0.20
Nodes (17): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), FinalStatusCell(), ReceiversPage(), init(), moneyLabel() (+9 more)

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.11
Nodes (38): CargoItemsEditor(), RegionsPage(), init(), SuppliersPage(), init(), initialForm, ZayavkaCreatePage(), loadLookups() (+30 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.14
Nodes (34): CargoItemsEditor(), CapacityRow(), formatNum(), TruckCapacityMeter(), initialForm, ZayavkaCreatePage(), loadLookups(), LOCATION_COLORS (+26 more)

### Community 17 - ".listPayableClients"
Cohesion: 0.22
Nodes (9): CashPayableClient, applyPayableSideAmounts(), Repo, normalizeSettleSide(), settlementKindFilter(), settleSideAllowsAgent(), settleSideAllowsWarehouse(), splitSourceShare() (+1 more)

### Community 18 - "ServerModel"
Cohesion: 0.13
Nodes (7): defaultChiqimKinds(), defaultKirimKinds(), defaultOmborKinds(), ServerModel, parseCashFilter(), respondCashCreated(), CashMovementFilter

### Community 19 - "Backend checks job (go test, vet)"
Cohesion: 0.40
Nodes (6): Backend checks job (go test, vet), CI Workflow, FLC_TEST_DATABASE_DSN, Frontend checks job (npm ci, lint, test, build), Migration integration test (internal/migrations), Postgres 16 test service (flc_test)

### Community 20 - "zayavkas"
Cohesion: 0.16
Nodes (18): zayavkas, measurement_units, zayavka_cargo_items, zayavka_vehicle_documents, warehouses, warehouse_kirim_items, warehouse_balance_items, warehouse_exceptions (+10 more)

### Community 21 - "Page"
Cohesion: 0.11
Nodes (44): ConfirmDialog(), InlineCreateCard(), ZayavkaMultiPicker(), MeasurementUnitsPage(), init(), ReceiversPage(), init(), RegionsPage() (+36 more)

### Community 22 - "Skeleton"
Cohesion: 0.28
Nodes (14): KirimAcceptDialog(), useAuth(), IchkiKirimPage(), KirimZayavkaDetailPage(), LoginPage(), acceptWarehouseKirim(), acceptWarehouseTransferKirim(), fetchPendingWarehouseTransfers() (+6 more)

### Community 23 - "ref_react_router_dom"
Cohesion: 0.14
Nodes (38): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSource() (+30 more)

### Community 24 - "ref_react"
Cohesion: 0.08
Nodes (49): buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), LoadCargoTable(), ratingMeta(), TruckPicker(), AGENT_TYPES (+41 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "Store"
Cohesion: 0.23
Nodes (8): main(), Connect(), All(), Apply(), Repo, Store, New(), RouteComment

### Community 27 - "database/sql.Tx"
Cohesion: 0.08
Nodes (26): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, agentAdvanceBalance(), Repo, lockAgentTx(), ensureAgentExistsTx(), ensureReceiverExistsTx() (+18 more)

### Community 28 - "Info"
Cohesion: 0.16
Nodes (5): ServerModel, ServerModel, isPasswordTooShort(), Info(), Warn()

### Community 29 - "Repo"
Cohesion: 0.08
Nodes (33): CashMovement, CashMovementsResponse, CashMovementSummary, CashPayableItem, CashPayableResponse, CashReceiverParty, PartyAdvanceBalance, sumAgentAdvances() (+25 more)

### Community 30 - "Repo"
Cohesion: 0.14
Nodes (11): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, parseCargoReadyAt() (+3 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend/src/components/Navbar.jsx"
Cohesion: 0.07
Nodes (34): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+26 more)

### Community 33 - "Client"
Cohesion: 0.23
Nodes (5): Client, isTokenError(), Device, envelope, Location

### Community 34 - "frontend/src/pages/ZayavkaListPage.jsx"
Cohesion: 0.26
Nodes (9): ZayavkaListPage(), fetchActiveZayavkas(), errorMessages, getErrorMessage(), getSuccessMessage(), successMessages, translateMessage(), getLoadStatusLabel() (+1 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.08
Nodes (53): ConfirmDialog(), HarajatlarCard(), LoadSummaryStrip(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), ChinaTruckSettingsPage(), load() (+45 more)

### Community 36 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.08
Nodes (43): Modal(), useSignedUploadUrls(), loadCargo(), isImagePath(), TransferDetailPage(), load(), UserDetailPage(), loadData() (+35 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "allocateSettleToReceivers"
Cohesion: 0.29
Nodes (8): TestAllocateSettleToReceiversBySideShare(), allocateAdvanceToUnpaid(), allocateSettleToReceivers(), TestAllocateAdvanceToUnpaid(), TestAllocateSettleToReceivers(), advanceApplyAllocation, unpaidCashSource, unpaidReceiver

### Community 40 - "validateAndParseArrivalDates"
Cohesion: 0.40
Nodes (5): loginAttempt, parseExpectedArrivalDate(), TestParseExpectedArrivalDate(), TestValidateAndParseArrivalDates(), validateAndParseArrivalDates()

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "frontend/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.16
Nodes (25): Money2(), EMPTY_DATA, getTransferStatusLabel(), OVERDUE_TYPES, ZayavkaAlertsPage(), CostCells(), formatNumber(), lineHref() (+17 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.16
Nodes (22): BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime(), MetaCell(), TRANSFER_STATUS_LABELS (+14 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.23
Nodes (11): TestUploadSignatureDependsOnPathAndExpiry(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestMoneyPairExclusive(), setupPayFixture(), TestAgentAdvanceGrantAndPay(), TestAgentAdvanceNeverNegative(), TestReceiverPayIntegration() (+3 more)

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

### Community 65 - "frontend — копия/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.15
Nodes (25): BalansPage(), loadBalance(), loadWarehouses(), STATUS_LABELS, loadBalance(), downloadCsv(), WarehouseExceptionsPage(), load() (+17 more)

### Community 68 - "Repo"
Cohesion: 0.11
Nodes (18): RateTripRequest, SaveTruckRequest, Truck, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot() (+10 more)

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

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.19
Nodes (13): downloadCargoTemplate(), findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS, findHeaderIndex() (+5 more)

### Community 131 - "index.js"
Cohesion: 0.16
Nodes (22): ToastContext, useToast(), availableOf(), ChiqimCreatePage(), EMPTY_TRANSPORT, UserDetailPage(), loadData(), deleteUser() (+14 more)

### Community 132 - "config.go"
Cohesion: 0.29
Nodes (10): applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors(), GPSConfig, JWTConfig (+2 more)

### Community 133 - "StartSrv"
Cohesion: 0.13
Nodes (12): loginLimiter, StartSrv(), maxUploadSize(), newLoginLimiter(), requestTimeout(), ParsedToken, fmtAny(), Utils (+4 more)

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 137 - "main"
Cohesion: 0.15
Nodes (13): main(), Debug(), Error(), extractResponseError(), Fatal(), GinMiddleware(), Init(), isReadOnlyMethod() (+5 more)

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 140 - "Field"
Cohesion: 0.13
Nodes (32): QTY_FIELDS, fx(), LoadSummaryStrip(), extensionLabel(), fileName(), isImagePath(), isPdfPath(), UploadedFilesCard() (+24 more)

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

## Knowledge Gaps
- **213 isolated node(s):** `logistics-backend`, `ServerModel`, `gpsPoint`, `ServerModel`, `AddTrackingExtraCostRequest` (+208 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 351 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **59 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `gpsPoint` to the rest of the system?**
  _213 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.10120399036807705 - nodes in this community are weakly interconnected._
- **Why does `MoliyaMovementsTable()` connect `frontend — копия/src/utils/moliya.js` to `frontend — копия/src/pages/UserDetailPage.jsx`, `formatMoneyWithCny`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `Plate` be split into smaller, more focused modules?**
  _Cohesion score 0.1310344827586207 - nodes in this community are weakly interconnected._
- **Why does `Truck` connect `Repo` to `m_zayavka.go`, `ServerModel`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `frontend — копия/src/services/api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05427547363031234 - nodes in this community are weakly interconnected._