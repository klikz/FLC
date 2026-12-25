package models

const (
	AgentLedgerEntryTypeTrackingCharge           = "tracking_charge"
	AgentLedgerEntryTypeWarehouseExceptionCharge = "warehouse_exception_charge"
	AgentLedgerEntryTypeTransferCharge           = "transfer_charge"
	AgentLedgerEntryTypeAgentPayment             = "agent_payment"

	AgentLedgerDirectionPlus  = "plus"
	AgentLedgerDirectionMinus = "minus"
)

type AgentLedgerEntry struct {
	ID                   int64   `json:"id"`
	AgentID              int64   `json:"agent_id"`
	AgentName            string  `json:"agent_name,omitempty"`
	EntryType            string  `json:"entry_type"`
	Direction            string  `json:"direction"`
	Currency             string  `json:"currency,omitempty"`
	AmountUSD            float64 `json:"amount_usd"`
	UsdCnyRate           float64 `json:"usd_cny_rate,omitempty"`
	AmountCNY            float64 `json:"amount_cny"`
	WarehouseID          int64   `json:"warehouse_id,omitempty"`
	TrackingID           int64   `json:"tracking_id,omitempty"`
	WarehouseExceptionID int64   `json:"warehouse_exception_id,omitempty"`
	WarehouseTransferID  int64   `json:"warehouse_transfer_id,omitempty"`
	ZayavkaID            int64   `json:"zayavka_id,omitempty"`
	ZayavkaName          string  `json:"zayavka_name,omitempty"`
	Comment              string  `json:"comment,omitempty"`
	CreatedBy            int64   `json:"created_by,omitempty"`
	CreatedByUsername    string  `json:"created_by_username,omitempty"`
	CreatedAt            string  `json:"created_at,omitempty"`
}

type AgentLedgerSummary struct {
	TotalPlusUSD  float64 `json:"total_plus_usd"`
	TotalMinusUSD float64 `json:"total_minus_usd"`
	BalanceUSD    float64 `json:"balance_usd"`
	TotalPlusCNY  float64 `json:"total_plus_cny"`
	TotalMinusCNY float64 `json:"total_minus_cny"`
	BalanceCNY    float64 `json:"balance_cny"`
	// Avans qoldig'i ledgerdan tashqarida: sana filtriga bog'liq emas, hozirgi holat.
	AdvanceUSD float64 `json:"advance_usd"`
	AdvanceCNY float64 `json:"advance_cny"`
}

type AgentLedgerReportResponse struct {
	Agents  []Agent            `json:"agents"`
	Entries []AgentLedgerEntry `json:"entries"`
	Summary AgentLedgerSummary `json:"summary"`
	// Ombor kirim/chiqimlari (warehouse ledger) — agent filtri tracking/transfer agenti bo'yicha.
	WarehouseEntries []WarehouseLedgerEntry `json:"warehouse_entries"`
	WarehouseSummary AgentLedgerSummary     `json:"warehouse_summary"`
}
