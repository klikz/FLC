package models

// DashboardResponse: bosh sahifa umumiy ko'rinishi. Ruxsat bo'lmagan bo'limlar nil (JSON da yo'q).
type DashboardResponse struct {
	Trucks     *DashboardTrucks     `json:"trucks,omitempty"`
	Warehouses *DashboardWarehouses `json:"warehouses,omitempty"`
	Finance    *DashboardFinance    `json:"finance,omitempty"`
	Alerts     *DashboardAlerts     `json:"alerts,omitempty"`
}

const (
	DashboardTruckKindTracking = "tracking"
	DashboardTruckKindTransfer = "transfer"
)

type DashboardTruck struct {
	Kind                string `json:"kind"`
	ID                  int64  `json:"id"`
	CarNumber           string `json:"car_number"`
	FromName            string `json:"from_name,omitempty"`
	ToName              string `json:"to_name,omitempty"`
	AgentName           string `json:"agent_name,omitempty"`
	LoadingDate         string `json:"loading_date"`
	ExpectedArrivalDate string `json:"expected_arrival_date,omitempty"`
}

type DashboardTrucks struct {
	ChinaToTashqiCount int              `json:"china_to_tashqi_count"`
	TashqiToIchkiCount int              `json:"tashqi_to_ichki_count"`
	Items              []DashboardTruck `json:"items"`
}

type DashboardWarehouse struct {
	ID                     int64  `json:"id"`
	Name                   string `json:"name"`
	PositionCount          int    `json:"position_count"`
	InTransitPositionCount int    `json:"in_transit_position_count"`
	ZayavkaCount           int    `json:"zayavka_count"`
}

type DashboardWarehouses struct {
	PositionTotal          int                  `json:"position_total"`
	InTransitPositionTotal int                  `json:"in_transit_position_total"`
	Items                  []DashboardWarehouse `json:"items"`
}

type DashboardParty struct {
	ID        int64   `json:"id"`
	Name      string  `json:"name"`
	AmountUSD float64 `json:"amount_usd"`
	AmountCNY float64 `json:"amount_cny"`
}

type DashboardFinance struct {
	CashBalanceUSD float64          `json:"cash_balance_usd"`
	CashBalanceCNY float64          `json:"cash_balance_cny"`
	AgentDebtUSD   float64          `json:"agent_debt_usd"`
	AgentDebtCNY   float64          `json:"agent_debt_cny"`
	ClientDebtUSD  float64          `json:"client_debt_usd"`
	ClientDebtCNY  float64          `json:"client_debt_cny"`
	TopAgents      []DashboardParty `json:"top_agents"`
	TopClients     []DashboardParty `json:"top_clients"`
}

type DashboardAlerts struct {
	Summary         ZayavkaAlertsSummary      `json:"summary"`
	OverdueArrivals []ZayavkaAlertOverdueItem `json:"overdue_arrivals"`
	OpenExceptions  []WarehouseException      `json:"open_exceptions"`
}
