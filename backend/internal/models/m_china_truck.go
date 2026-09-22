package models



type ChinaTruckSettings struct {

	MaxWeightKg float64 `json:"max_weight_kg"`

	MaxVolumeM3 float64 `json:"max_volume_m3"`

	UsdCnyRate  float64 `json:"usd_cny_rate"`

	UpdatedAt   string  `json:"updated_at,omitempty"`

}



type UpdateChinaTruckSettingsRequest struct {

	MaxWeightKg float64 `json:"max_weight_kg" binding:"required,gt=0"`

	MaxVolumeM3 float64 `json:"max_volume_m3" binding:"required,gt=0"`

	UsdCnyRate  float64 `json:"usd_cny_rate" binding:"required,gt=0"`

}



type CargoUnitCost struct {

	ID              int64   `json:"id"`

	CargoItemID     int64   `json:"cargo_item_id"`

	CargoName       string  `json:"cargo_name,omitempty"`

	AgentID         int64   `json:"agent_id"`

	AgentName       string  `json:"agent_name,omitempty"`

	TrackingID          int64   `json:"tracking_id,omitempty"`
	WarehouseTransferID int64   `json:"warehouse_transfer_id,omitempty"`
	ZayavkaID           int64   `json:"zayavka_id,omitempty"`

	ShippedQuantity float64 `json:"shipped_quantity"`

	AmountUSD       float64 `json:"amount_usd"`

	UsdCnyRate      float64 `json:"usd_cny_rate"`

	AmountCNY       float64 `json:"amount_cny"`

	UnitCost        float64 `json:"unit_cost"`

	UnitCostCNY     float64 `json:"unit_cost_cny"`

	WeightKg        float64 `json:"weight_kg"`

	VolumeM3        float64 `json:"volume_m3"`

	CreatedAt       string  `json:"created_at,omitempty"`

}


