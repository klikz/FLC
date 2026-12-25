package models

const (
	CashMovementDirectionIn  = "in"
	CashMovementDirectionOut = "out"

	CashKindReceiverIn           = "receiver_in"
	CashKindReceiverAdvanceIn    = "receiver_advance_in"
	CashKindReceiverTrackingIn   = "receiver_tracking_in"
	CashKindAgentAdvanceGrant    = "agent_advance_grant"
	CashKindAgentPaymentOut      = "agent_payment_out"
	CashKindAgentAdvanceApply    = "agent_advance_apply"
	CashKindReceiverAdvanceApply = "receiver_advance_apply"
	CashKindWarehousePaymentOut  = "warehouse_payment_out"
	CashKindReceiverCrossSettle  = "receiver_cross_settle"

	CashSettleSideAgent     = "agent"
	CashSettleSideWarehouse = "warehouse"

	CashLimitSideAgentAdvance = "agent_advance"
)

type CashMovement struct {
	ID                     int64   `json:"id"`
	Kind                   string  `json:"kind"`
	Direction              string  `json:"direction"`
	AmountUSD              float64 `json:"amount_usd"`
	UsdCnyRate             float64 `json:"usd_cny_rate"`
	AmountCNY              float64 `json:"amount_cny"`
	Currency               string  `json:"currency,omitempty"`
	ReceiverID             int64   `json:"receiver_id,omitempty"`
	ReceiverName           string  `json:"receiver_name,omitempty"`
	AgentID                int64   `json:"agent_id,omitempty"`
	AgentName              string  `json:"agent_name,omitempty"`
	WarehouseID            int64   `json:"warehouse_id,omitempty"`
	WarehouseName          string  `json:"warehouse_name,omitempty"`
	ZayavkaID              int64   `json:"zayavka_id,omitempty"`
	ZayavkaName            string  `json:"zayavka_name,omitempty"`
	TrackingID             int64   `json:"tracking_id,omitempty"`
	WarehouseTransferID    int64   `json:"warehouse_transfer_id,omitempty"`
	AgentLedgerEntryID     int64   `json:"agent_ledger_entry_id,omitempty"`
	WarehouseLedgerEntryID int64   `json:"warehouse_ledger_entry_id,omitempty"`
	ParentMovementID       int64   `json:"parent_movement_id,omitempty"`
	ParentKind             string  `json:"parent_kind,omitempty"`
	ParentAgentName        string  `json:"parent_agent_name,omitempty"`
	SettledReceivers       string  `json:"settled_receivers,omitempty"`
	SettleSide             string  `json:"settle_side,omitempty"`
	Comment                string  `json:"comment,omitempty"`
	CreatedBy              int64   `json:"created_by,omitempty"`
	CreatedByUsername      string  `json:"created_by_username,omitempty"`
	CreatedAt              string  `json:"created_at,omitempty"`
	VoidedAt               string  `json:"voided_at,omitempty"`
	VoidedBy               int64   `json:"voided_by,omitempty"`
	VoidedByUsername       string  `json:"voided_by_username,omitempty"`
	IsVoided               bool    `json:"is_voided"`
}

type CreateCashMovementRequest struct {
	Kind                string  `json:"kind"`
	Direction           string  `json:"direction"`
	Currency            string  `json:"currency"`
	AmountUSD           float64 `json:"amount_usd"`
	AmountCNY           float64 `json:"amount_cny"`
	UsdCnyRate          float64 `json:"usd_cny_rate"`
	ReceiverID          int64   `json:"receiver_id"`
	AgentID             int64   `json:"agent_id"`
	WarehouseID         int64   `json:"warehouse_id"`
	ZayavkaID           int64   `json:"zayavka_id"`
	TrackingID          int64   `json:"tracking_id"`
	WarehouseTransferID int64   `json:"warehouse_transfer_id"`
	Comment             string  `json:"comment"`
	SettleSide          string  `json:"settle_side"`
	IdempotencyKey      string  `json:"idempotency_key"`
}

// ReceiverPayRequest: kompaniya mijoz balansidan agent va/yoki omborga to'laydi.
type ReceiverPayRequest struct {
	ReceiverID          int64   `json:"receiver_id"`
	TrackingID          int64   `json:"tracking_id"`
	WarehouseTransferID int64   `json:"warehouse_transfer_id"`
	AgentUSD            float64 `json:"agent_usd"`
	AgentCNY            float64 `json:"agent_cny"`
	WarehouseUSD        float64 `json:"warehouse_usd"`
	WarehouseCNY        float64 `json:"warehouse_cny"`
	Comment             string  `json:"comment"`
	IdempotencyKey      string  `json:"idempotency_key"`
}

type PartyAdvanceBalance struct {
	ID         int64   `json:"id"`
	Name       string  `json:"name"`
	BalanceUSD float64 `json:"balance_usd"`
	BalanceCNY float64 `json:"balance_cny"`
}

type CashMovementSummary struct {
	TotalInUSD              float64               `json:"total_in_usd"`
	TotalOutUSD             float64               `json:"total_out_usd"`
	BalanceUSD              float64               `json:"balance_usd"`
	TotalInCNY              float64               `json:"total_in_cny"`
	TotalOutCNY             float64               `json:"total_out_cny"`
	BalanceCNY              float64               `json:"balance_cny"`
	AgentAdvanceTotalUSD    float64               `json:"agent_advance_total_usd"`
	AgentAdvanceTotalCNY    float64               `json:"agent_advance_total_cny"`
	ReceiverAdvanceTotalUSD float64               `json:"receiver_advance_total_usd"`
	ReceiverAdvanceTotalCNY float64               `json:"receiver_advance_total_cny"`
	AgentAdvances           []PartyAdvanceBalance `json:"agent_advances"`
	ReceiverAdvances        []PartyAdvanceBalance `json:"receiver_advances"`
}

type CashMovementsResponse struct {
	Movements  []CashMovement      `json:"movements"`
	Summary    CashMovementSummary `json:"summary"`
	Receivers  []Receiver          `json:"receivers"`
	Agents     []Agent             `json:"agents"`
	Warehouses []Warehouse         `json:"warehouses,omitempty"`
}

type CashPayableClient struct {
	ReceiverID   int64   `json:"receiver_id"`
	ReceiverName string  `json:"receiver_name"`
	ChargedUSD   float64 `json:"charged_usd"`
	PaidUSD      float64 `json:"paid_usd"`
	RemainingUSD float64 `json:"remaining_usd"`
	ChargedCNY   float64 `json:"charged_cny"`
	PaidCNY      float64 `json:"paid_cny"`
	RemainingCNY float64 `json:"remaining_cny"`
}

type CashPayableItem struct {
	Kind                     string              `json:"kind"`
	ID                       int64               `json:"id"`
	Label                    string              `json:"label"`
	ChargedUSD               float64             `json:"charged_usd"`
	PaidUSD                  float64             `json:"paid_usd"`
	RemainingUSD             float64             `json:"remaining_usd"`
	ChargedCNY               float64             `json:"charged_cny"`
	PaidCNY                  float64             `json:"paid_cny"`
	RemainingCNY             float64             `json:"remaining_cny"`
	ZayavkaID                int64               `json:"zayavka_id,omitempty"`
	ZayavkaName              string              `json:"zayavka_name,omitempty"`
	ReceiverID               int64               `json:"receiver_id,omitempty"`
	ReceiverName             string              `json:"receiver_name,omitempty"`
	AgentID                  int64               `json:"agent_id,omitempty"`
	AgentName                string              `json:"agent_name,omitempty"`
	AgentAdvanceAvailableUSD float64             `json:"agent_advance_available_usd,omitempty"`
	AgentRemainingUSD        float64             `json:"agent_remaining_usd,omitempty"`
	AgentRemainingCNY        float64             `json:"agent_remaining_cny,omitempty"`
	WarehouseID              int64               `json:"warehouse_id,omitempty"`
	WarehouseName            string              `json:"warehouse_name,omitempty"`
	WarehouseRemainingUSD    float64             `json:"warehouse_remaining_usd,omitempty"`
	WarehouseRemainingCNY    float64             `json:"warehouse_remaining_cny,omitempty"`
	ReceiverAgentOwedUSD     float64             `json:"receiver_agent_owed_usd,omitempty"`
	ReceiverAgentOwedCNY     float64             `json:"receiver_agent_owed_cny,omitempty"`
	ReceiverWarehouseOwedUSD float64             `json:"receiver_warehouse_owed_usd,omitempty"`
	ReceiverWarehouseOwedCNY float64             `json:"receiver_warehouse_owed_cny,omitempty"`
	Clients                  []CashPayableClient `json:"clients,omitempty"`
}

// CashReceiverParty: mijoz hisobi (USD va CNY alohida).
// Balance = net (kirim − mijoz nomidan to'langan); Advance = max(0, net); Debt = max(0, −net);
// Unpaid = agent + ombor ulushidan hali to'lanmagani; Final = net − Unpaid.
type CashReceiverParty struct {
	ID                 int64   `json:"id"`
	Name               string  `json:"name"`
	DepositedUSD       float64 `json:"deposited_usd"`
	DepositedCNY       float64 `json:"deposited_cny"`
	SpentUSD           float64 `json:"spent_usd"`
	SpentCNY           float64 `json:"spent_cny"`
	AdvanceUSD         float64 `json:"advance_usd"`
	AdvanceCNY         float64 `json:"advance_cny"`
	DebtUSD            float64 `json:"debt_usd"`
	DebtCNY            float64 `json:"debt_cny"`
	BalanceUSD         float64 `json:"balance_usd"`
	BalanceCNY         float64 `json:"balance_cny"`
	UnpaidUSD          float64 `json:"unpaid_usd"`
	UnpaidCNY          float64 `json:"unpaid_cny"`
	UnpaidAgentUSD     float64 `json:"unpaid_agent_usd"`
	UnpaidAgentCNY     float64 `json:"unpaid_agent_cny"`
	UnpaidWarehouseUSD float64 `json:"unpaid_warehouse_usd"`
	UnpaidWarehouseCNY float64 `json:"unpaid_warehouse_cny"`
	FinalUSD           float64 `json:"final_usd"`
	FinalCNY           float64 `json:"final_cny"`
}

type CashPayableResponse struct {
	Items                    []CashPayableItem   `json:"items"`
	BalanceUSD               float64             `json:"balance_usd"`
	BalanceCNY               float64             `json:"balance_cny"`
	AdvanceUSD               float64             `json:"advance_usd"`
	AdvanceCNY               float64             `json:"advance_cny"`
	DebtUSD                  float64             `json:"debt_usd"`
	DebtCNY                  float64             `json:"debt_cny"`
	UnpaidTotalUSD           float64             `json:"unpaid_total_usd"`
	UnpaidTotalCNY           float64             `json:"unpaid_total_cny"`
	DepositedUSD             float64             `json:"deposited_usd"`
	DepositedCNY             float64             `json:"deposited_cny"`
	SpentUSD                 float64             `json:"spent_usd"`
	SpentCNY                 float64             `json:"spent_cny"`
	UnpaidAgentUSD           float64             `json:"unpaid_agent_usd"`
	UnpaidAgentCNY           float64             `json:"unpaid_agent_cny"`
	UnpaidWarehouseUSD       float64             `json:"unpaid_warehouse_usd"`
	UnpaidWarehouseCNY       float64             `json:"unpaid_warehouse_cny"`
	FinalUSD                 float64             `json:"final_usd"`
	FinalCNY                 float64             `json:"final_cny"`
	AgentAdvanceAvailableUSD float64             `json:"agent_advance_available_usd,omitempty"`
	AgentAdvanceAvailableCNY float64             `json:"agent_advance_available_cny,omitempty"`
	Parties                  []CashReceiverParty `json:"parties,omitempty"`
}

type CreateCashMovementResult struct {
	Movements []CashMovement `json:"movements"`
}

type CashPayableZayavka struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

type CashPayableDetailResponse struct {
	Item                   CashPayableItem        `json:"item"`
	AgentID                int64                  `json:"agent_id"`
	AgentName              string                 `json:"agent_name"`
	AgentAdvanceUSD        float64                `json:"agent_advance_usd"`
	AgentAdvanceCNY        float64                `json:"agent_advance_cny"`
	WarehouseID            int64                  `json:"warehouse_id,omitempty"`
	WarehouseName          string                 `json:"warehouse_name,omitempty"`
	CarNumber              string                 `json:"car_number,omitempty"`
	Zayavkas               []CashPayableZayavka   `json:"zayavkas"`
	Movements              []CashMovement         `json:"movements"`
	LedgerEntries          []AgentLedgerEntry     `json:"ledger_entries"`
	WarehouseLedgerEntries []WarehouseLedgerEntry `json:"warehouse_ledger_entries,omitempty"`
}
