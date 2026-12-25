# Graph Report - FLC  (2026-11-04)

## Corpus Check
- 377 files · ~189,067 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 8, (none) 7, .work 1)

## Summary
- 2384 nodes · 8930 edges · 137 communities (78 shown, 59 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 193 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bad6f29a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m_zayavka.go
- frontend/src/services/api.js
- Badge
- github.com/gin-gonic/gin.Context
- context.Context
- frontend/src/App.jsx
- Repo
- frontend — копия/src/services/api.js
- roundMoney
- frontend — копия/src/App.jsx
- frontend — копия/src/utils/moliya.js
- frontend/src/pages/MoliyaChiqimDetailPage.jsx
- ref_react
- frontend/package.json
- frontend — копия/src/components/LongTextAssist.jsx
- frontend — копия/src/pages/ZayavkaCreatePage.jsx
- frontend/src/pages/ZayavkaDetailPage.jsx
- Page
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- Card
- frontend/src/pages/ZayavkaAlertsPage.jsx
- frontend/src/pages/WarehouseExceptionsPage.jsx
- index.js
- FLC deployment and operations
- ServerModel
- database/sql.Tx
- Info
- .listPayableClients
- Repo
- dev.mjs
- frontend — копия/src/pages/ZayavkaAlertsPage.jsx
- Client
- Store
- frontend — копия/src/pages/TrackingCreatePage.jsx
- frontend — копия/src/pages/UserDetailPage.jsx
- frontend — копия/package.json
- TruckReportPage.jsx
- CashPayableDetailResponse
- frontend — копия/src/pages/ZayavkaDocumentsPage.jsx
- dispatchWarehouseChiqimLineTx
- ref_react_router_dom
- ServerModel
- frontend — копия/src/utils/money.js
- users
- cash_movements
- testing.T
- Repo
- React + Vite
- ServerModel
- trackings
- Order (Zakaz) creation process
- ServerModel
- ServerModel
- agentAdvanceBalance
- agent_ledger_entries
- cargo_unit_costs
- ServerModel
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- ServerModel
- CLAUDE.md
- #root mount + /src/main.jsx module
- frontend — копия/src/pages/TrackingDetailPage.jsx
- Repo
- loginLimiter
- ChinaTruckSettings
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- .UpdateUzbekistanTruckSettings
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- frontend/src/utils/zayavkaExcel.js
- config.go
- Utils
- bodyCaptureWriter
- logistics-backend
- frontend — копия/.oxlintrc.json
- New
- routecomments.go
- frontend/src/utils/permissionGroups.js
- React + Vite
- ServerModel

## God Nodes (most connected - your core abstractions)
1. `Card()` - 100 edges
2. `Page()` - 87 edges
3. `PageHeader()` - 86 edges
4. `Skeleton()` - 83 edges
5. `EmptyState()` - 80 edges
6. `Button()` - 78 edges
7. `Field()` - 68 edges
8. `roundMoney()` - 52 edges
9. `App()` - 52 edges
10. `formatDateTime()` - 52 edges

## Surprising Connections (you probably didn't know these)
- `StartSrv()` --calls--> `requestTimeout()`  [INFERRED]
  backend/internal/api/api.go → backend/internal/api/security_middleware.go
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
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

## Communities (137 total, 59 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.09
Nodes (50): gpsPoint, maskCostSummary(), CreateTrackingRequest, TruckTrip, TruckTripFilter, TruckTripSummary, CargoCostSummary, ZayavkaReportResponse (+42 more)

### Community 1 - "frontend/src/services/api.js"
Cohesion: 0.10
Nodes (22): ToastContext, KirimCreatePage(), loadCargo(), loadWarehouses(), UserDetailPage(), loadData(), api, deleteUser() (+14 more)

### Community 2 - "Badge"
Cohesion: 0.13
Nodes (32): fx(), LoadSummaryStrip(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSource(), ChinaTransitPage(), TransferDetailPage() (+24 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.08
Nodes (7): ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.06
Nodes (15): Permission, CreateZayavkaStatusRequest, ZayavkaStatus, User, MeasurementUnit, Receiver, Region, Supplier (+7 more)

### Community 5 - "frontend/src/App.jsx"
Cohesion: 0.05
Nodes (60): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+52 more)

### Community 6 - "Repo"
Cohesion: 0.09
Nodes (16): maskBalanceItemMoney(), maskBalanceItemsMoney(), CashMovementsResponse, Agent, Warehouse, WarehouseBalanceItem, WarehouseBalanceItemDetail, WarehouseCargoItem (+8 more)

### Community 7 - "frontend — копия/src/services/api.js"
Cohesion: 0.05
Nodes (51): ToastContext, ToastProvider(), useToast(), ChinaTransitPage(), load(), statusLabel(), availableOf(), ChiqimCreatePage() (+43 more)

### Community 8 - "roundMoney"
Cohesion: 0.06
Nodes (33): maskTrackingCargoMoney(), Tracking, TrackingCargoItem, TrackingExtraCostEntry, CreateWarehouseTransferRequest, WarehouseTransfer, WarehouseTransferExtraCostEntry, WarehouseTransferLine (+25 more)

### Community 9 - "frontend — копия/src/App.jsx"
Cohesion: 0.06
Nodes (57): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+49 more)

### Community 10 - "frontend — копия/src/utils/moliya.js"
Cohesion: 0.05
Nodes (114): Modal(), AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource() (+106 more)

### Community 11 - "frontend/src/pages/MoliyaChiqimDetailPage.jsx"
Cohesion: 0.05
Nodes (126): Modal(), AgentAdvanceGrantModal(), AgentAdvancePayModal(), GrantForm(), handleSubmit(), PayForm(), handleSubmit(), selectPosition() (+118 more)

### Community 12 - "ref_react"
Cohesion: 0.10
Nodes (31): ConfirmDialog(), StarRating(), STARS, EMPTY, TruckFormDialog(), extensionLabel(), fileName(), isImagePath() (+23 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.05
Nodes (38): dependencies, axios, exceljs, leaflet, react, react-dom, react-leaflet, react-router-dom (+30 more)

### Community 14 - "frontend — копия/src/components/LongTextAssist.jsx"
Cohesion: 0.52
Nodes (6): isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue()

### Community 15 - "frontend — копия/src/pages/ZayavkaCreatePage.jsx"
Cohesion: 0.11
Nodes (39): CargoItemsEditor(), RegionsPage(), init(), SuppliersPage(), init(), initialForm, ZayavkaCreatePage(), loadLookups() (+31 more)

### Community 16 - "frontend/src/pages/ZayavkaDetailPage.jsx"
Cohesion: 0.12
Nodes (36): CargoItemsEditor(), init(), init(), init(), init(), init(), initialForm, ZayavkaCreatePage() (+28 more)

### Community 17 - "Page"
Cohesion: 0.12
Nodes (37): Money2(), ChinaTruckSettingsPage(), load(), BASE_LAYERS, DEFAULT_CENTER, FitBounds(), GpsTestPage(), markerIcon (+29 more)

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
Cohesion: 0.19
Nodes (37): InlineCreateCard(), LoadCargoTable(), AGENT_TYPES, AgentsPage(), getAgentTypeLabel(), MeasurementUnitsPage(), ReceiversPage(), RegionsPage() (+29 more)

### Community 22 - "frontend/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.38
Nodes (10): EMPTY_DATA, getTransferStatusLabel(), OVERDUE_TYPES, ZayavkaAlertsPage(), ALERT_FILTERS, getEmptyAlertMessage(), getExceptionWarehouseLink(), getOverdueActionLink() (+2 more)

### Community 23 - "frontend/src/pages/WarehouseExceptionsPage.jsx"
Cohesion: 0.15
Nodes (25): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BalansPage(), loadBalance(), loadWarehouses(), STATUS_LABELS (+17 more)

### Community 24 - "index.js"
Cohesion: 0.09
Nodes (47): buildRows(), DEFAULT_TITLES, HarajatlarCard(), setField(), CapacityRow(), formatNum(), TruckCapacityMeter(), ratingMeta() (+39 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 27 - "database/sql.Tx"
Cohesion: 0.09
Nodes (24): CreateCashMovementRequest, CreateCashMovementResult, ReceiverPayRequest, Repo, ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx(), Repo (+16 more)

### Community 28 - "Info"
Cohesion: 0.15
Nodes (8): ServerModel, isPasswordTooShort(), Debug(), Error(), Fatal(), GinMiddleware(), Info(), Warn()

### Community 29 - ".listPayableClients"
Cohesion: 0.22
Nodes (9): CashPayableClient, applyPayableSideAmounts(), Repo, normalizeSettleSide(), settlementKindFilter(), settleSideAllowsAgent(), settleSideAllowsWarehouse(), splitSourceShare() (+1 more)

### Community 30 - "Repo"
Cohesion: 0.10
Nodes (16): WarehouseException, ZayavkaAlertOverdueItem, ZayavkaAlertsResponse, CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument (+8 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "frontend — копия/src/pages/ZayavkaAlertsPage.jsx"
Cohesion: 0.06
Nodes (43): AppLayout(), Logo(), isOverflowing(), isTextInput(), LongTextAssist(), syncTitle(), TEXT_TYPES, writeValue() (+35 more)

### Community 33 - "Client"
Cohesion: 0.23
Nodes (5): Client, isTokenError(), Device, envelope, Location

### Community 34 - "Store"
Cohesion: 0.15
Nodes (14): main(), StartSrv(), maxUploadSize(), Init(), TestFreshDatabaseMigrations(), Run(), Repo, Store (+6 more)

### Community 35 - "frontend — копия/src/pages/TrackingCreatePage.jsx"
Cohesion: 0.09
Nodes (36): ConfirmDialog(), HarajatlarCard(), formatNum(), TruckCapacityMeter(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init() (+28 more)

### Community 36 - "frontend — копия/src/pages/UserDetailPage.jsx"
Cohesion: 0.12
Nodes (28): load(), UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection() (+20 more)

### Community 37 - "frontend — копия/package.json"
Cohesion: 0.06
Nodes (34): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+26 more)

### Community 38 - "TruckReportPage.jsx"
Cohesion: 0.14
Nodes (22): RFC-3339, FILTERS, TrackingListPage(), zayavkaLabel(), CommentCell(), FILTER_KEYS, RATED_OPTIONS, toDateInput() (+14 more)

### Community 39 - "CashPayableDetailResponse"
Cohesion: 0.11
Nodes (16): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, CashPayableDetailResponse, CashPayableZayavka, WarehouseLedgerEntry, Repo, summarizeAgentLedger() (+8 more)

### Community 40 - "frontend — копия/src/pages/ZayavkaDocumentsPage.jsx"
Cohesion: 0.21
Nodes (15): useSignedUploadUrls(), loadCargo(), load(), documentSections, getFileExtensionLabel(), getFileKind(), isImageFile(), isPdfFile() (+7 more)

### Community 41 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

### Community 42 - "ref_react_router_dom"
Cohesion: 0.23
Nodes (15): KirimAcceptDialog(), QTY_FIELDS, useAuth(), IchkiKirimPage(), loadWarehouses(), KirimZayavkaDetailPage(), LoginPage(), acceptWarehouseKirim() (+7 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "frontend — копия/src/utils/money.js"
Cohesion: 0.09
Nodes (42): LoadSummaryStrip(), BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime(), MetaCell() (+34 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - "testing.T"
Cohesion: 0.15
Nodes (17): TestUploadSignatureDependsOnPathAndExpiry(), extractResponseError(), isReadOnlyMethod(), TestExtractResponseError(), TestIsReadOnlyMethod(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestMoneyPairExclusive() (+9 more)

### Community 48 - "Repo"
Cohesion: 0.10
Nodes (28): CashMovement, CashMovementSummary, CashPayableItem, CashPayableResponse, CashReceiverParty, PartyAdvanceBalance, cashKindAffectsCashIn(), cashKindAffectsCashOut() (+20 more)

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

### Community 55 - "agentAdvanceBalance"
Cohesion: 0.50
Nodes (3): agentAdvanceBalance(), lockAgentTx(), rowQuerier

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

### Community 65 - "frontend — копия/src/pages/TrackingDetailPage.jsx"
Cohesion: 0.11
Nodes (38): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BalansPage(), loadBalance(), loadWarehouses(), STATUS_LABELS (+30 more)

### Community 68 - "Repo"
Cohesion: 0.11
Nodes (18): RateTripRequest, SaveTruckRequest, Truck, AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot() (+10 more)

### Community 70 - "loginLimiter"
Cohesion: 0.20
Nodes (8): loginAttempt, loginLimiter, newLoginLimiter(), requestTimeout(), parseExpectedArrivalDate(), TestParseExpectedArrivalDate(), TestValidateAndParseArrivalDates(), validateAndParseArrivalDates()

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

### Community 79 - ".UpdateUzbekistanTruckSettings"
Cohesion: 0.40
Nodes (3): UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, Repo

### Community 86 - "frontend/src/utils/zayavkaExcel.js"
Cohesion: 0.31
Nodes (7): downloadCargoTemplate(), findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS

### Community 132 - "config.go"
Cohesion: 0.24
Nodes (12): main(), applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), TestLoadErrors(), Connect() (+4 more)

### Community 133 - "Utils"
Cohesion: 0.33
Nodes (3): ParsedToken, fmtAny(), Utils

### Community 136 - "frontend — копия/.oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 137 - "New"
Cohesion: 0.40
Nodes (6): md5Hex(), New(), signature(), TestLocationsCachesTokenAndParses(), TestNotConfigured(), TestSignature()

### Community 138 - "routecomments.go"
Cohesion: 0.83
Nodes (3): All(), Apply(), RouteComment

### Community 139 - "frontend/src/utils/permissionGroups.js"
Cohesion: 0.50
Nodes (4): GROUP_ORDER, GROUP_TITLES, groupKeyForRoute(), groupPermissions()

### Community 142 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + Vite

## Knowledge Gaps
- **209 isolated node(s):** `logistics-backend`, `gpsPoint`, `ServerModel`, `AddTrackingExtraCostRequest`, `UpdateTripArrivalRequest` (+204 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 349 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **59 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Client` connect `Client` to `m_zayavka.go`, `New`, `ServerModel`, `loginLimiter`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `gpsPoint`, `ServerModel` to the rest of the system?**
  _209 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m_zayavka.go` be split into smaller, more focused modules?**
  _Cohesion score 0.09246123909359111 - nodes in this community are weakly interconnected._
- **Why does `Run()` connect `Store` to `m_zayavka.go`, `Info`, `context.Context`, `testing.T`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `frontend/src/services/api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10338680926916222 - nodes in this community are weakly interconnected._
- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `database/sql.Tx`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `Badge` be split into smaller, more focused modules?**
  _Cohesion score 0.13170731707317074 - nodes in this community are weakly interconnected._