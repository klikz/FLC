package models

type ZayavkaStatus struct {
	Code      string  `json:"code"`
	Name      string  `json:"name"`
	Color     string  `json:"color"`
	LoadRule  *string `json:"load_rule,omitempty"`
	SortOrder int     `json:"sort_order"`
	CreatedAt string  `json:"created_at,omitempty"`
}

type CreateZayavkaStatusRequest struct {
	Code      string  `json:"code" binding:"required"`
	Name      string  `json:"name" binding:"required"`
	Color     string  `json:"color" binding:"required"`
	LoadRule  *string `json:"load_rule"`
	SortOrder int     `json:"sort_order"`
}

type Tracking struct {
	ID                     int64   `json:"id"`
	ZayavkaID              int64   `json:"zayavka_id"`
	ZayavkaName            string  `json:"zayavka_name,omitempty"`
	RegionName             string  `json:"region_name,omitempty"`
	WarehouseID            int64   `json:"warehouse_id,omitempty"`
	WarehouseName          string  `json:"warehouse_name,omitempty"`
	AgentID                int64   `json:"agent_id,omitempty"`
	AgentName              string  `json:"agent_name,omitempty"`
	LoadingDate            string  `json:"loading_date"`
	ExpectedArrivalDate    string  `json:"expected_arrival_date,omitempty"`
	CarNumber              string  `json:"car_number"`
	GPSDevice              string  `json:"gps_device,omitempty"`
	TruckID                int64   `json:"truck_id,omitempty"`
	DriverName             string  `json:"driver_name,omitempty"`
	AmountUSD             float64 `json:"amount_usd"`
	ExtraCostsUSD          float64 `json:"extra_costs_usd"`
	UsdCnyRate             float64 `json:"usd_cny_rate,omitempty"`
	AmountCNY              float64 `json:"amount_cny"`
	ExtraCostsCNY          float64 `json:"extra_costs_cny"`
	Currency              string  `json:"currency,omitempty"`
	AgentAmountUSD         float64 `json:"agent_amount_usd,omitempty"`
	AgentAmountCNY         float64 `json:"agent_amount_cny,omitempty"`
	AgentCurrency          string  `json:"agent_currency,omitempty"`
	CreatedBy              int64   `json:"created_by,omitempty"`
	CreatedAt              string  `json:"created_at,omitempty"`
	HasOpenException       bool    `json:"has_open_exception,omitempty"`
	OpenExceptionCount     int     `json:"open_exception_count,omitempty"`
	ResolvedExceptionCount int     `json:"resolved_exception_count,omitempty"`
	ExtraCostsLocked       bool    `json:"extra_costs_locked,omitempty"`
}

type TrackingCargoItem struct {
	ID                     int64   `json:"id"`
	Name                   string  `json:"name"`
	Model                  string  `json:"model,omitempty"`
	Quantity               float64 `json:"quantity"`
	PlannedQuantity        float64 `json:"planned_quantity,omitempty"`
	ShippedQuantity        float64 `json:"shipped_quantity,omitempty"`
	AmountUSD              float64 `json:"amount_usd,omitempty"`
	UsdCnyRate             float64 `json:"usd_cny_rate,omitempty"`
	AmountCNY              float64 `json:"amount_cny,omitempty"`
	AcceptedQuantity       float64 `json:"accepted_quantity,omitempty"`
	RejectedQuantity       float64 `json:"rejected_quantity,omitempty"`
	IsComplete             bool    `json:"is_complete,omitempty"`
	LoadStatus             string  `json:"load_status,omitempty"`
	MeasurementUnitID      int64   `json:"measurement_unit_id"`
	Batch                  string  `json:"batch,omitempty"`
	ZayavkaID              int64   `json:"zayavka_id,omitempty"`
	ZayavkaName            string  `json:"zayavka_name,omitempty"`
	ReceiverID             int64   `json:"receiver_id,omitempty"`
	ReceiverName           string  `json:"receiver_name,omitempty"`
	HasOpenException       bool    `json:"has_open_exception,omitempty"`
	OpenExceptionCodes     string  `json:"open_exception_codes,omitempty"`
	ResolvedExceptionCount int     `json:"resolved_exception_count,omitempty"`
}

type TrackingExtraCostEntry struct {
	ID                int64   `json:"id"`
	TrackingID        int64   `json:"tracking_id"`
	AmountUSD         float64 `json:"amount_usd"`
	AmountCNY         float64 `json:"amount_cny"`
	UsdCnyRate        float64 `json:"usd_cny_rate"`
	Comment           string  `json:"comment"`
	CreatedBy         int64   `json:"created_by,omitempty"`
	CreatedByUsername string  `json:"created_by_username,omitempty"`
	CreatedAt         string  `json:"created_at,omitempty"`
}

type AddTrackingExtraCostRequest struct {
	AmountUSD float64 `json:"amount_usd" binding:"gte=0"`
	AmountCNY float64 `json:"amount_cny" binding:"gte=0"`
	Comment   string  `json:"comment" binding:"required"`
}

type CreateTrackingRequest struct {
	ZayavkaID           int64                    `json:"zayavka_id"`
	WarehouseID         int64                    `json:"warehouse_id" binding:"required"`
	AgentID             int64                    `json:"agent_id" binding:"required"`
	LoadingDate         string                   `json:"loading_date" binding:"required"`
	ExpectedArrivalDate string                   `json:"expected_arrival_date" binding:"required"`
	TruckID             int64                    `json:"truck_id"`
	CarNumber           string                   `json:"car_number"`
	GPSDevice           string                   `json:"gps_device"`
	DriverName         string                   `json:"-"`
	DriverPhone         string                   `json:"-"`
	AmountUSD           float64                  `json:"amount_usd" binding:"gte=0"`
	AmountCNY           float64                  `json:"amount_cny" binding:"gte=0"`
	ExtraCostsUSD       float64                  `json:"extra_costs_usd" binding:"gte=0"`
	ExtraCostsCNY       float64                  `json:"extra_costs_cny" binding:"gte=0"`
	AgentAmountUSD      float64                  `json:"agent_amount_usd" binding:"gte=0"`
	AgentAmountCNY      float64                  `json:"agent_amount_cny" binding:"gte=0"`
	UsdCnyRate          float64                  `json:"usd_cny_rate" binding:"gte=0"`
	CargoItems          []TrackingCargoLineInput `json:"cargo_items" binding:"required,min=1"`
}
