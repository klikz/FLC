package models

const (
	WarehouseLedgerEntryTypeTrackingCharge = "warehouse_tracking_charge"
	WarehouseLedgerEntryTypeTransferCharge = "warehouse_transfer_charge"
	WarehouseLedgerEntryTypeExtraCharge    = "warehouse_extra_charge"
	WarehouseLedgerEntryTypePayment        = "warehouse_payment"

	WarehouseLedgerDirectionPlus  = "plus"
	WarehouseLedgerDirectionMinus = "minus"
)

type WarehouseLedgerEntry struct {
	ID                  int64   `json:"id"`
	WarehouseID         int64   `json:"warehouse_id"`
	WarehouseName       string  `json:"warehouse_name,omitempty"`
	EntryType           string  `json:"entry_type"`
	Direction           string  `json:"direction"`
	Currency            string  `json:"currency"`
	AmountUSD           float64 `json:"amount_usd"`
	UsdCnyRate          float64 `json:"usd_cny_rate"`
	AmountCNY           float64 `json:"amount_cny"`
	TrackingID          int64   `json:"tracking_id,omitempty"`
	WarehouseTransferID int64   `json:"warehouse_transfer_id,omitempty"`
	ZayavkaID           int64   `json:"zayavka_id,omitempty"`
	ZayavkaName         string  `json:"zayavka_name,omitempty"`
	Comment             string  `json:"comment,omitempty"`
	CreatedBy           int64   `json:"created_by,omitempty"`
	CreatedByUsername   string  `json:"created_by_username,omitempty"`
	CreatedAt           string  `json:"created_at,omitempty"`
}
