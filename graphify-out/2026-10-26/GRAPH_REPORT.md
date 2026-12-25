# Graph Report - FLC  (2026-10-21)

## Corpus Check
- 246 files · ~115,510 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 6, .css 3, .work 1)

## Summary
- 1527 nodes · 4883 edges · 140 communities (79 shown, 61 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 153 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bad6f29a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m_zayavka.go
- summarizeCashMovements
- KirimZayavkaDetailPage.jsx
- github.com/gin-gonic/gin.Context
- context.Context
- App.jsx
- Repo
- UserDetailPage.jsx
- Repo
- CashPayableItem
- logger.go
- moliya.js
- money.js
- frontend/package.json
- roundMoney
- Store
- ZayavkaCreatePage.jsx
- config.go
- ServerModel
- Backend checks job (go test, vet)
- zayavkas
- api.js
- ZayavkaAlertsPage.jsx
- react-router-dom
- TrackingCreatePage.jsx
- FLC deployment and operations
- testing.T
- database/sql.Tx
- Info
- .listPayableClients
- Repo
- dev.mjs
- react
- utils.test.js
- CashPayableDetailResponse
- ChiqimCreatePage.jsx
- ZayavkaDocumentsPage.jsx
- Repo
- .payForReceiverTx
- WarehouseException
- Utils
- allocateSettleToReceivers
- WarehouseExceptionsPage.jsx
- ServerModel
- BalansItemDetailPage.jsx
- users
- cash_movements
- .receiverOwedOnSourceTx
- Repo
- React + Vite
- ServerModel
- trackings
- Order (Zakaz) creation process
- ServerModel
- AgentLedgerEntry
- validateAndParseArrivalDates
- agent_ledger_entries
- cargo_unit_costs
- ServerModel
- .signUploadURL
- warehouse_transfer_lines
- warehouse_ledger_entries
- .AgentLedgerReport
- CLAUDE.md
- #root mount + /src/main.jsx module
- CashAmountExceedsError
- Repo
- fetchWarehouses
- .AcceptWarehouseKirim
- security_middleware.go
- .UpdateUzbekistanTruckSettings
- dispatchWarehouseChiqimLineTx
- ChinaTruckSettings
- .oxlintrc.json
- warehouse_kirim_transactions
- warehouse_gdn_lines
- package.json
- .userHasRoute
- ServerModel
- ServerModel
- .Routes
- 002_create_shipments.sql
- 003_create_delivery_metrics.sql
- 010_create_yur_types.sql
- 024_create_regions.sql
- ChinaTransitPage.jsx
- zayavkaExcel.js
- ToastContext.jsx
- .WarehouseBalanceItemDetail
- SuppliersPage.jsx
- bodyCaptureWriter
- logistics-backend
- ServerModel
- computeReceiverPosition
- .AdminDashboard
- .UzbekistanTruckSettingsGet

## God Nodes (most connected - your core abstractions)
1. `react` - 50 edges
2. `App()` - 48 edges
3. `roundMoney()` - 43 edges
4. `react-router-dom` - 40 edges
5. `MoliyaKirimPage()` - 37 edges
6. `formatMoneyWithCny()` - 34 edges
7. `MoliyaChiqimDetailPage()` - 33 edges
8. `MoliyaOmborDetailPage()` - 33 edges
9. `fetchWarehouses()` - 26 edges
10. `TrackingDetailPage()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `TestLoadErrors()` --calls--> `Load()`  [INFERRED]
  backend/internal/config/config_test.go → backend/internal/config/config.go
- `TestReceiverPaidKinds()` --calls--> `receiverPaidKinds()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash.go
- `summarizeCashMovements()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash.go → backend/internal/store/r_money.go
- `sumPayableUnpaidTotals()` --calls--> `roundMoney()`  [INFERRED]
  backend/internal/store/r_cash_list.go → backend/internal/store/r_money.go
- `TestSumPayableUnpaidTotals()` --calls--> `sumPayableUnpaidTotals()`  [INFERRED]
  backend/internal/store/r_cash_test.go → backend/internal/store/r_cash_list.go

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Order (zayavka) to tracking workflow** — text_document_order_creation_process, text_document_order_types, text_document_zayavka_royhat, text_document_new_tracking [INFERRED 0.85]

## Communities (140 total, 61 thin omitted)

### Community 0 - "m_zayavka.go"
Cohesion: 0.15
Nodes (15): AddTrackingExtraCostRequest, AddWarehouseTransferExtraCostRequest, ChangePermissionRequest, CreateAgentRequest, CreateMeasurementUnitRequest, CreateReceiverRequest, CreateRegionRequest, CreateSupplierRequest (+7 more)

### Community 1 - "summarizeCashMovements"
Cohesion: 0.40
Nodes (6): cashKindAffectsCashIn(), cashKindAffectsCashOut(), receiverPaidKinds(), summarizeCashMovements(), TestReceiverPaidKinds(), TestSummarizeCashMovements()

### Community 2 - "KirimZayavkaDetailPage.jsx"
Cohesion: 0.21
Nodes (16): ChinaTruckSettingsPage(), load(), IchkiKirimPage(), loadWarehouses(), KirimZayavkaDetailPage(), acceptWarehouseKirim(), acceptWarehouseTransferKirim(), fetchChinaTruckSettings() (+8 more)

### Community 3 - "github.com/gin-gonic/gin.Context"
Cohesion: 0.11
Nodes (4): ServerModel, ServerModel, ServerModel, ServerModel

### Community 4 - "context.Context"
Cohesion: 0.09
Nodes (9): Permission, User, MeasurementUnit, Region, YurType, Repo, Repo, Repo (+1 more)

### Community 5 - "App.jsx"
Cohesion: 0.07
Nodes (46): AgentReportPage, AgentsPage, App(), BalansItemDetailPage, BalansPage, ChinaTransitPage, ChinaTruckSettingsPage, ChiqimCreatePage (+38 more)

### Community 6 - "Repo"
Cohesion: 0.09
Nodes (13): Agent, Warehouse, WarehouseBalanceItem, WarehouseBalanceItemDetail, WarehouseCargoItem, WarehouseChiqimHistoryItem, WarehouseKirimHistoryItem, ZayavkaCargoWarehouseDetail (+5 more)

### Community 7 - "UserDetailPage.jsx"
Cohesion: 0.16
Nodes (23): UserDetailPage(), loadData(), BALANCE_STATUS_LABELS, ExceptionCards(), formatQty(), TRANSFER_STATUS_LABELS, WarehouseSection(), ZayavkaCargoDetailPage() (+15 more)

### Community 8 - "Repo"
Cohesion: 0.08
Nodes (20): maskTrackingCargoMoney(), CreateTrackingRequest, Tracking, TrackingCargoItem, TrackingExtraCostEntry, CreateWarehouseTransferRequest, WarehouseTransfer, WarehouseTransferExtraCostEntry (+12 more)

### Community 9 - "CashPayableItem"
Cohesion: 0.24
Nodes (10): CashPayableItem, CashPayableResponse, CashReceiverParty, sumAgentPayableUnpaidTotals(), sumPayableUnpaidTotals(), sumReceiverParties(), applyReceiverPartyToResponse(), attachPayableClients() (+2 more)

### Community 10 - "logger.go"
Cohesion: 0.17
Nodes (10): Debug(), Error(), extractResponseError(), Fatal(), GinMiddleware(), Init(), isReadOnlyMethod(), TestExtractResponseError() (+2 more)

### Community 11 - "moliya.js"
Cohesion: 0.05
Nodes (122): Modal(), AccountCard(), AdvanceUsageNote(), MoliyaMovementsTable(), MoliyaSummary(), MoneyPairInputs(), ReceiverAccountPanel(), canPayClientSource() (+114 more)

### Community 12 - "money.js"
Cohesion: 0.18
Nodes (20): isImagePath(), TransferDetailPage(), load(), UsdCurrencyPage(), load(), addWarehouseTransferExtraCost(), allocateAmountByCW(), buildPricedCargoLines() (+12 more)

### Community 13 - "frontend/package.json"
Cohesion: 0.06
Nodes (30): dependencies, axios, exceljs, react, react-dom, react-router-dom, devDependencies, oxlint (+22 more)

### Community 14 - "roundMoney"
Cohesion: 0.20
Nodes (12): WarehouseLedgerEntry, clampSettle(), exclusiveCurrencyAmounts(), ledgerBudget(), receiverOwed(), splitLedger(), TestReceiverOwedDebtAndSettleClamp(), moneyInput() (+4 more)

### Community 15 - "Store"
Cohesion: 0.19
Nodes (11): main(), main(), Connect(), TestFreshDatabaseMigrations(), Run(), All(), Apply(), Repo (+3 more)

### Community 16 - "ZayavkaCreatePage.jsx"
Cohesion: 0.17
Nodes (27): CargoItemsEditor(), formatNum(), TruckCapacityMeter(), initialForm, ZayavkaCreatePage(), loadLookups(), LOCATION_ORDER, WarehouseQty() (+19 more)

### Community 17 - "config.go"
Cohesion: 0.36
Nodes (8): applyEnvironment(), Config, DatabaseConfig, Load(), TestLoad(), JWTConfig, LogConfig, ServerConfig

### Community 18 - "ServerModel"
Cohesion: 0.13
Nodes (7): defaultChiqimKinds(), defaultKirimKinds(), defaultOmborKinds(), ServerModel, parseCashFilter(), respondCashCreated(), CashMovementFilter

### Community 19 - "Backend checks job (go test, vet)"
Cohesion: 0.40
Nodes (6): Backend checks job (go test, vet), CI Workflow, FLC_TEST_DATABASE_DSN, Frontend checks job (npm ci, lint, test, build), Migration integration test (internal/migrations), Postgres 16 test service (flc_test)

### Community 20 - "zayavkas"
Cohesion: 0.16
Nodes (18): zayavkas, measurement_units, zayavka_cargo_items, zayavka_vehicle_documents, warehouses, warehouse_kirim_items, warehouse_balance_items, warehouse_exceptions (+10 more)

### Community 21 - "api.js"
Cohesion: 0.15
Nodes (13): MeasurementUnitsPage(), init(), RegionsPage(), init(), YurTypesPage(), init(), api, createMeasurementUnit() (+5 more)

### Community 22 - "ZayavkaAlertsPage.jsx"
Cohesion: 0.33
Nodes (12): loadAlerts(), getOverdueTypeLabel(), getTransferStatusLabel(), ZayavkaAlertsPage(), load(), fetchZayavkaAlerts(), ALERT_FILTERS, getEmptyAlertMessage() (+4 more)

### Community 23 - "react-router-dom"
Cohesion: 0.17
Nodes (16): AppLayout(), Logo(), Navbar(), AuthContext, AuthProvider(), emptyFinance, financeFromProfile(), readStoredUser() (+8 more)

### Community 24 - "TrackingCreatePage.jsx"
Cohesion: 0.10
Nodes (30): HarajatlarCard(), LoadSummaryStrip(), ZayavkaMultiPicker(), AGENT_TYPES, AgentsPage(), init(), getAgentTypeLabel(), getFileExtensionLabel() (+22 more)

### Community 25 - "FLC deployment and operations"
Cohesion: 0.29
Nodes (6): Build and run, Configuration and environment variables, FLC deployment and operations, Health and readiness, Logging and rotation, Runtime prerequisites

### Community 26 - "testing.T"
Cohesion: 0.11
Nodes (20): TestUploadSignatureDependsOnPathAndExpiry(), TestLoadErrors(), TestExpectedArrivalMigrationDefinesSchemaAndRoute(), TestDropTransportMigrationRemovesFeatureArtifacts(), TestMoneyPairExclusive(), cashPayableItemOpen(), splitAdvanceThenCash(), setupPayFixture() (+12 more)

### Community 27 - "database/sql.Tx"
Cohesion: 0.13
Nodes (16): CreateCashMovementRequest, ensureAgentExistsTx(), ensureReceiverExistsTx(), ensureZayavkaExistsTx(), Repo, checkLanesWithinLimit(), exceedsLimit(), lockCashSourceTx() (+8 more)

### Community 28 - "Info"
Cohesion: 0.19
Nodes (4): ServerModel, isPasswordTooShort(), Info(), Warn()

### Community 29 - ".listPayableClients"
Cohesion: 0.39
Nodes (7): CashPayableClient, applyPayableSideAmounts(), normalizeSettleSide(), settleSideAllowsAgent(), settleSideAllowsWarehouse(), splitSourceShare(), TestSplitSourceShareAndSettleSide()

### Community 30 - "Repo"
Cohesion: 0.15
Nodes (10): CreateZayavkaRequest, Zayavka, ZayavkaCargoItem, ZayavkaCargoItemDetail, ZayavkaVehicleDocument, ensurePartnerID(), Repo, resolveZayavkaVolumeM3() (+2 more)

### Community 31 - "dev.mjs"
Cohesion: 0.20
Nodes (14): backendDir, bindRestartHotkey(), frontendDir, killApiPortListeners(), killProcessTree(), log(), pipeOutput(), restartBackend() (+6 more)

### Community 32 - "react"
Cohesion: 0.20
Nodes (10): UsersPage(), init(), ZayavkaStatusesPage(), init(), createUser(), fetchUsers(), fetchZayavkaStatuses(), roleLabels (+2 more)

### Community 33 - "utils.test.js"
Cohesion: 0.24
Nodes (10): ZayavkaListPage(), init(), fetchActiveZayavkas(), errorMessages, getErrorMessage(), getSuccessMessage(), successMessages, translateMessage() (+2 more)

### Community 34 - "CashPayableDetailResponse"
Cohesion: 0.37
Nodes (3): CashPayableDetailResponse, CashPayableZayavka, Repo

### Community 35 - "ChiqimCreatePage.jsx"
Cohesion: 0.23
Nodes (14): useToast(), availableOf(), ChiqimCreatePage(), loadWarehouses(), EMPTY_TRANSPORT, formatDateTime(), FinalStatusCell(), ReceiversPage() (+6 more)

### Community 36 - "ZayavkaDocumentsPage.jsx"
Cohesion: 0.21
Nodes (14): ConfirmDialog(), useSignedUploadUrls(), documentSections, getFileExtensionLabel(), getFileKind(), isImageFile(), isPdfFile(), ZayavkaDocumentsPage() (+6 more)

### Community 37 - "Repo"
Cohesion: 0.28
Nodes (3): Receiver, Supplier, Repo

### Community 38 - ".payForReceiverTx"
Cohesion: 0.27
Nodes (7): CreateCashMovementResult, ReceiverPayRequest, Repo, moneyLanes(), TestMoneyLanes(), moneyLane, partyPayParams

### Community 39 - "WarehouseException"
Cohesion: 0.36
Nodes (5): WarehouseException, ZayavkaAlertOverdueItem, ZayavkaAlertsResponse, Repo, ZayavkaAlertsSummary

### Community 40 - "Utils"
Cohesion: 0.19
Nodes (7): ParsedToken, fmtAny(), Utils, NewUtils(), TestIssueAndParseToken(), TestParseTokenIgnoresNonStringIdentityClaims(), TestParseTokenRejectsInvalidTokens()

### Community 41 - "allocateSettleToReceivers"
Cohesion: 0.29
Nodes (8): TestAllocateSettleToReceiversBySideShare(), allocateAdvanceToUnpaid(), allocateSettleToReceivers(), TestAllocateAdvanceToUnpaid(), TestAllocateSettleToReceivers(), advanceApplyAllocation, unpaidCashSource, unpaidReceiver

### Community 42 - "WarehouseExceptionsPage.jsx"
Cohesion: 0.15
Nodes (25): AgentReportPage(), load(), openExceptionDialog(), renderSourceCell(), BalansPage(), loadBalance(), loadWarehouses(), STATUS_LABELS (+17 more)

### Community 43 - "ServerModel"
Cohesion: 0.18
Nodes (4): ServerModel, isAllowedDocumentUpload(), isAllowedZayavkaDocumentType(), listZayavkaFilesByDocumentType()

### Community 44 - "BalansItemDetailPage.jsx"
Cohesion: 0.33
Nodes (9): BALANCE_STATUS_LABELS, BalansItemDetailPage(), load(), costSourceLabel(), formatDate(), formatDateTime(), MetaCell(), TRANSFER_STATUS_LABELS (+1 more)

### Community 45 - "users"
Cohesion: 0.21
Nodes (8): users, routes, user_route_permissions, permissions, tracking_extra_cost_entries, tracking_extra_cost_entries_tracking_id_idx, warehouse_transfer_extra_cost_entries, warehouse_transfer_extra_cost_entries_transfer_id_idx

### Community 46 - "cash_movements"
Cohesion: 0.22
Nodes (10): receivers, suppliers, cash_movements, cash_movements_active_idx, cash_movements_agent_created_idx, cash_movements_created_idx, cash_movements_receiver_created_idx, agent_ledger_active_idx (+2 more)

### Community 47 - ".receiverOwedOnSourceTx"
Cohesion: 0.31
Nodes (4): Repo, ledgerFK(), receiverSourceOwedSQL(), settlementKindFilter()

### Community 48 - "Repo"
Cohesion: 0.24
Nodes (10): CashMovement, CashMovementsResponse, CashMovementSummary, PartyAdvanceBalance, cashMovementSelectSQL(), cashRegisterFromReceiverAdvances(), Repo, scanCashMovement() (+2 more)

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

### Community 54 - "AgentLedgerEntry"
Cohesion: 0.31
Nodes (7): AgentLedgerEntry, AgentLedgerReportResponse, AgentLedgerSummary, Repo, summarizeAgentLedger(), TestSummarizeAgentLedger(), AgentLedgerFilter

### Community 55 - "validateAndParseArrivalDates"
Cohesion: 0.40
Nodes (5): parseExpectedArrivalDate(), TestParseExpectedArrivalDate(), TestValidateAndParseArrivalDates(), validateAndParseArrivalDates(), parseCargoReadyAt()

### Community 56 - "agent_ledger_entries"
Cohesion: 0.29
Nodes (7): agents, agents_name_type_active_uidx, agent_ledger_agent_created_idx, agent_ledger_entries, agent_ledger_exception_charge_uidx, agent_ledger_tracking_charge_uidx, agent_ledger_type_created_idx

### Community 57 - "cargo_unit_costs"
Cohesion: 0.27
Nodes (8): cargo_unit_costs, cargo_unit_costs_agent_created_idx, cargo_unit_costs_cargo_created_idx, cargo_unit_costs_tracking_idx, china_truck_settings, agent_ledger_entries_transfer_charge_uidx, cargo_unit_costs_transfer_idx, uzbekistan_truck_settings

### Community 58 - "ServerModel"
Cohesion: 0.22
Nodes (3): ServerModel, FromContext(), L()

### Community 59 - ".signUploadURL"
Cohesion: 0.31
Nodes (4): escapeUploadPath(), ServerModel, safeUploadPath(), TestSafeUploadPath()

### Community 60 - "warehouse_transfer_lines"
Cohesion: 0.33
Nodes (8): warehouse_transfer_lines, warehouse_transfer_lines_balance_idx, warehouse_transfer_lines_zayavka_idx, warehouse_transfers, warehouse_transfers_to_status_idx, warehouse_transfer_lines_balance_open_idx, warehouse_transfer_lines_cargo_idx, warehouse_transfer_lines_transfer_idx

### Community 61 - "warehouse_ledger_entries"
Cohesion: 0.33
Nodes (7): cash_movements_warehouse_created_idx, warehouse_ledger_entries, warehouse_ledger_tracking_charge_uidx, warehouse_ledger_transfer_charge_uidx, warehouse_ledger_warehouse_created_idx, warehouse_ledger_tracking_extra_uidx, warehouse_ledger_transfer_extra_uidx

### Community 66 - "Repo"
Cohesion: 0.33
Nodes (3): CreateZayavkaStatusRequest, ZayavkaStatus, Repo

### Community 67 - "fetchWarehouses"
Cohesion: 0.28
Nodes (11): KirimCreatePage(), loadCargo(), loadWarehouses(), PAGE_COPY, WarehousesPage(), init(), createWarehouse(), deleteWarehouse() (+3 more)

### Community 68 - ".AcceptWarehouseKirim"
Cohesion: 0.32
Nodes (6): AcceptWarehouseTransferKirimRequest, AcceptWarehouseKirimRequest, TestValidateExceptionAmount(), validateExceptionAmount(), moneySnapshot(), isValidExceptionCode()

### Community 69 - "security_middleware.go"
Cohesion: 0.31
Nodes (6): loginAttempt, loginLimiter, StartSrv(), maxUploadSize(), newLoginLimiter(), requestTimeout()

### Community 70 - ".UpdateUzbekistanTruckSettings"
Cohesion: 0.40
Nodes (3): UpdateUzbekistanTruckSettingsRequest, UzbekistanTruckSettings, Repo

### Community 71 - "dispatchWarehouseChiqimLineTx"
Cohesion: 0.47
Nodes (4): AcceptWarehouseChiqimRequest, WarehouseChiqimLineInput, dispatchWarehouseChiqimLineTx(), chiqimGdnMeta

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

### Community 85 - "ChinaTransitPage.jsx"
Cohesion: 0.70
Nodes (4): ChinaTransitPage(), load(), statusLabel(), fetchInTransitWarehouseTransfers()

### Community 86 - "zayavkaExcel.js"
Cohesion: 0.39
Nodes (6): findHeaderIndex(), findUnitId(), getCellValue(), normalizeHeader(), parseCargoExcel(), TEMPLATE_HEADERS

### Community 131 - "ToastContext.jsx"
Cohesion: 0.48
Nodes (5): ToastContext, ToastProvider(), registerToastHandlers(), createSafeId(), isSecureContext()

### Community 132 - ".WarehouseBalanceItemDetail"
Cohesion: 0.40
Nodes (4): maskBalanceItemMoney(), maskBalanceItemsMoney(), maskCostSummary(), CargoCostSummary

### Community 133 - "SuppliersPage.jsx"
Cohesion: 0.60
Nodes (4): SuppliersPage(), init(), createSupplier(), deleteSupplier()

### Community 137 - "computeReceiverPosition"
Cohesion: 0.50
Nodes (4): computeReceiverPosition(), TestComputeReceiverPosition(), receiverMoneyLane, receiverPosition

## Knowledge Gaps
- **106 isolated node(s):** `logistics-backend`, `ServerModel`, `ServerModel`, `AddTrackingExtraCostRequest`, `LoginRequest` (+101 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 222 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **61 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `respondCashCreated()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`, `.payForReceiverTx`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **What connects `logistics-backend`, `ServerModel`, `ServerModel` to the rest of the system?**
  _106 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `github.com/gin-gonic/gin.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.10606060606060606 - nodes in this community are weakly interconnected._
- **Why does `Run()` connect `Store` to `m_zayavka.go`, `context.Context`, `logger.go`, `testing.T`, `Info`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `context.Context` be split into smaller, more focused modules?**
  _Cohesion score 0.08787878787878788 - nodes in this community are weakly interconnected._
- **Why does `parseCashFilter()` connect `ServerModel` to `m_zayavka.go`, `github.com/gin-gonic/gin.Context`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06988120195667366 - nodes in this community are weakly interconnected._