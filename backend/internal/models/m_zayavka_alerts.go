package models

const (
	ZayavkaAlertTypeOverdueTracking = "overdue_tracking"
	ZayavkaAlertTypeOverdueTransfer = "overdue_transfer"
	ZayavkaAlertTypeOverdueLoading  = "overdue_loading"
)

type ZayavkaAlertOverdueItem struct {
	Type                string `json:"type"`
	EntityID            int64  `json:"entity_id"`
	ZayavkaID           int64  `json:"zayavka_id"`
	ZayavkaName         string `json:"zayavka_name,omitempty"`
	AgentName           string `json:"agent_name,omitempty"`
	CarNumber           string `json:"car_number"`
	WarehouseID         int64  `json:"warehouse_id,omitempty"`
	WarehouseName       string `json:"warehouse_name,omitempty"`
	FromWarehouseName   string `json:"from_warehouse_name,omitempty"`
	LoadingDate         string `json:"loading_date"`
	ExpectedArrivalDate string `json:"expected_arrival_date"`
	CargoReadyAt        string `json:"cargo_ready_at,omitempty"`
	DaysOverdue         int    `json:"days_overdue"`
	Status              string `json:"status,omitempty"`
	StatusName          string `json:"status_name,omitempty"`
}

type ZayavkaAlertsSummary struct {
	OverdueTotal        int `json:"overdue_total"`
	OpenExceptionsTotal int `json:"open_exceptions_total"`
	Total               int `json:"total"`
}

type ZayavkaAlertsResponse struct {
	Summary         ZayavkaAlertsSummary      `json:"summary"`
	OverdueArrivals []ZayavkaAlertOverdueItem `json:"overdue_arrivals"`
	OpenExceptions  []WarehouseException      `json:"open_exceptions"`
}
