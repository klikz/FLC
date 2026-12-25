package models

const (
	TransferStatusInTransit         = "in_transit"
	TransferStatusPartiallyReceived = "partially_received"
	TransferStatusReceived          = "received"
)

type WarehouseTransferLineInput struct {
	BalanceItemID   int64   `json:"balance_item_id" binding:"required"`
	ShippedQuantity float64 `json:"shipped_quantity" binding:"required,gt=0"`
	AmountUSD       float64 `json:"amount_usd" binding:"gte=0"`
	AmountCNY       float64 `json:"amount_cny" binding:"gte=0"`
}

type CreateWarehouseTransferRequest struct {
	FromWarehouseID     int64                        `json:"from_warehouse_id" binding:"required"`
	ToWarehouseID       int64                        `json:"to_warehouse_id" binding:"required"`
	AgentID             int64                        `json:"agent_id"`
	TruckID             int64                        `json:"truck_id"`
	CarNumber           string                       `json:"car_number"`
	DriverPhone         string                       `json:"-"`
	LoadingDate         string                       `json:"loading_date" binding:"required"`
	ExpectedArrivalDate string                       `json:"expected_arrival_date" binding:"required"`
	DriverName          string                       `json:"driver_name"`
	TruckProfile        string                       `json:"truck_profile"`
	MaxWeightKg         float64                      `json:"max_weight_kg" binding:"required,gt=0"`
	MaxVolumeM3         float64                      `json:"max_volume_m3" binding:"required,gt=0"`
	AmountUSD           float64                      `json:"amount_usd" binding:"gte=0"`
	AmountCNY           float64                      `json:"amount_cny" binding:"gte=0"`
	ExtraCostsUSD       float64                      `json:"extra_costs_usd" binding:"gte=0"`
	ExtraCostsCNY       float64                      `json:"extra_costs_cny" binding:"gte=0"`
	AgentAmountUSD      float64                      `json:"agent_amount_usd" binding:"gte=0"`
	AgentAmountCNY      float64                      `json:"agent_amount_cny" binding:"gte=0"`
	DeclarantAgentID    int64                        `json:"declarant_agent_id"`
	DeclarantAmountUSD  float64                      `json:"declarant_amount_usd" binding:"gte=0"`
	DeclarantAmountCNY  float64                      `json:"declarant_amount_cny" binding:"gte=0"`
	UsdCnyRate          float64                      `json:"usd_cny_rate" binding:"gte=0"`
	GPSDevice           string                       `json:"gps_device"`
	Lines               []WarehouseTransferLineInput `json:"lines" binding:"required,min=1"`
}

type WarehouseTransferLine struct {
	ID                int64   `json:"id"`
	TransferID        int64   `json:"transfer_id,omitempty"`
	BalanceItemID     int64   `json:"balance_item_id"`
	CargoItemID       int64   `json:"cargo_item_id"`
	ZayavkaID         int64   `json:"zayavka_id"`
	ZayavkaName       string  `json:"zayavka_name,omitempty"`
	ReceiverID        int64   `json:"receiver_id,omitempty"`
	ReceiverName      string  `json:"receiver_name,omitempty"`
	Name              string  `json:"name"`
	Model             string  `json:"model,omitempty"`
	MeasurementUnit   string  `json:"measurement_unit,omitempty"`
	Batch             string  `json:"batch,omitempty"`
	ShippedQuantity   float64 `json:"shipped_quantity"`
	ReceivedQuantity  float64 `json:"received_quantity"`
	AcceptedQuantity  float64 `json:"accepted_quantity"`
	RejectedQuantity  float64 `json:"rejected_quantity"`
	RemainingQuantity float64 `json:"remaining_quantity,omitempty"`
	AmountUSD         float64 `json:"amount_usd,omitempty"`
	UsdCnyRate        float64 `json:"usd_cny_rate,omitempty"`
	AmountCNY         float64 `json:"amount_cny,omitempty"`
	IsComplete        bool    `json:"is_complete"`
}

type WarehouseTransfer struct {
	ID                  int64                   `json:"id"`
	FromWarehouseID     int64                   `json:"from_warehouse_id"`
	FromWarehouseName   string                  `json:"from_warehouse_name,omitempty"`
	ToWarehouseID       int64                   `json:"to_warehouse_id"`
	ToWarehouseName     string                  `json:"to_warehouse_name,omitempty"`
	AgentID             int64                   `json:"agent_id,omitempty"`
	AgentName           string                  `json:"agent_name,omitempty"`
	DeclarantAgentID    int64                   `json:"declarant_agent_id,omitempty"`
	DeclarantAgentName  string                  `json:"declarant_agent_name,omitempty"`
	CarNumber           string                  `json:"car_number"`
	LoadingDate         string                  `json:"loading_date"`
	ExpectedArrivalDate string                  `json:"expected_arrival_date,omitempty"`
	DriverName          string                  `json:"driver_name,omitempty"`
	GPSDevice           string                  `json:"gps_device,omitempty"`
	TruckProfile        string                  `json:"truck_profile,omitempty"`
	MaxWeightKg         float64                 `json:"max_weight_kg,omitempty"`
	MaxVolumeM3         float64                 `json:"max_volume_m3,omitempty"`
	AmountUSD         float64 `json:"amount_usd,omitempty"`
	ExtraCostsUSD     float64 `json:"extra_costs_usd,omitempty"`
	UsdCnyRate        float64 `json:"usd_cny_rate,omitempty"`
	AmountCNY         float64 `json:"amount_cny,omitempty"`
	ExtraCostsCNY     float64 `json:"extra_costs_cny,omitempty"`
	Currency          string  `json:"currency,omitempty"`
	AgentAmountUSD    float64 `json:"agent_amount_usd,omitempty"`
	AgentAmountCNY    float64 `json:"agent_amount_cny,omitempty"`
	AgentCurrency     string  `json:"agent_currency,omitempty"`
	DeclarantAmountUSD float64 `json:"declarant_amount_usd,omitempty"`
	DeclarantAmountCNY float64 `json:"declarant_amount_cny,omitempty"`
	Status            string  `json:"status"`
	CreatedBy           int64                   `json:"created_by,omitempty"`
	CreatedAt           string                  `json:"created_at,omitempty"`
	ExtraCostsLocked    bool                    `json:"extra_costs_locked,omitempty"`
	Lines               []WarehouseTransferLine `json:"lines,omitempty"`
}

type WarehouseTransferExtraCostEntry struct {
	ID                  int64   `json:"id"`
	WarehouseTransferID int64   `json:"warehouse_transfer_id"`
	AmountUSD           float64 `json:"amount_usd"`
	AmountCNY           float64 `json:"amount_cny"`
	UsdCnyRate          float64 `json:"usd_cny_rate"`
	Comment             string  `json:"comment"`
	CreatedBy           int64   `json:"created_by,omitempty"`
	CreatedByUsername   string  `json:"created_by_username,omitempty"`
	CreatedAt           string  `json:"created_at,omitempty"`
}

type AddWarehouseTransferExtraCostRequest struct {
	AmountUSD float64 `json:"amount_usd" binding:"gte=0"`
	AmountCNY float64 `json:"amount_cny" binding:"gte=0"`
	Comment   string  `json:"comment" binding:"required"`
}

type AcceptWarehouseTransferKirimRequest struct {
	TransferLineID   int64   `json:"transfer_line_id" binding:"required"`
	ReceivedQuantity float64 `json:"received_quantity" binding:"required,gt=0"`
	AcceptedQuantity float64 `json:"accepted_quantity" binding:"gte=0"`
	RejectedQuantity float64 `json:"rejected_quantity" binding:"gte=0"`
	AmountUSD        float64 `json:"amount_usd" binding:"gte=0"`
	AmountCNY        float64 `json:"amount_cny" binding:"gte=0"`
	UsdCnyRate       float64 `json:"usd_cny_rate" binding:"gte=0"`
	ExceptionCode    string  `json:"exception_code"`
	Comment          string  `json:"comment"`
}
