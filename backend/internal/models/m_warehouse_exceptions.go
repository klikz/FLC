package models

const (
	LoadStatusLoaded    = "loaded"
	LoadStatusPartial   = "partial"
	LoadStatusNotLoaded = "not_loaded"

	ExceptionNotLoaded     = "not_loaded"
	ExceptionShortShipment = "short_shipment"
	ExceptionDamaged       = "damaged"
	ExceptionWrongItem     = "wrong_item"
	ExceptionQualityHold   = "quality_hold"
	ExceptionRefused       = "refused"

	ExceptionStatusOpen         = "open"
	ExceptionStatusUnderReview  = "under_review"
	ExceptionStatusResolved     = "resolved"
)

var WarehouseExceptionCodes = []string{
	ExceptionNotLoaded,
	ExceptionShortShipment,
	ExceptionDamaged,
	ExceptionWrongItem,
	ExceptionQualityHold,
	ExceptionRefused,
}

type TrackingCargoLineInput struct {
	CargoItemID     int64   `json:"cargo_item_id" binding:"required"`
	ShippedQuantity float64 `json:"shipped_quantity" binding:"gte=0"`
	AmountUSD       float64 `json:"amount_usd" binding:"gte=0"`
	AmountCNY       float64 `json:"amount_cny" binding:"gte=0"`
}

type WarehouseException struct {
	ID                  int64   `json:"id"`
	GRNLineID           int64   `json:"grn_line_id"`
	WarehouseID         int64   `json:"warehouse_id"`
	WarehouseName       string  `json:"warehouse_name,omitempty"`
	WarehouseType       string  `json:"warehouse_type,omitempty"`
	CarNumber           string  `json:"car_number,omitempty"`
	AgentName           string  `json:"agent_name,omitempty"`
	ZayavkaID           int64   `json:"zayavka_id"`
	ZayavkaName         string  `json:"zayavka_name,omitempty"`
	CargoItemID         int64   `json:"cargo_item_id"`
	CargoName           string  `json:"cargo_name,omitempty"`
	ExceptionCode       string  `json:"exception_code"`
	Quantity            float64 `json:"quantity"`
	AmountUSD           float64 `json:"amount_usd"`
	UsdCnyRate          float64 `json:"usd_cny_rate"`
	AmountCNY           float64 `json:"amount_cny"`
	Status              string  `json:"status"`
	Comment             string  `json:"comment,omitempty"`
	CreatedBy           int64   `json:"created_by,omitempty"`
	CreatedByUsername   string  `json:"created_by_username,omitempty"`
	ResolvedBy          int64   `json:"resolved_by,omitempty"`
	ResolvedByUsername  string  `json:"resolved_by_username,omitempty"`
	ResolvedAt          string  `json:"resolved_at,omitempty"`
	ResolutionComment   string  `json:"resolution_comment,omitempty"`
	CreatedAt           string  `json:"created_at,omitempty"`
}

type ResolveWarehouseExceptionRequest struct {
	Status            string `json:"status" binding:"required"`
	ResolutionComment string `json:"resolution_comment"`
}
