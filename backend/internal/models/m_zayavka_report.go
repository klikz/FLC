package models

type ZayavkaReportFilter struct {
	DateFrom   string
	DateTo     string
	ReceiverID int64
	Status     string
}

// ZayavkaReportRow — hisobot ro'yxatidagi bitta zayavka. Chiqim = pozitsiyalar total_cost yig'indisi;
// Diff = Tender − Chiqim (USD va CNY alohida, convert yo'q).
type ZayavkaReportRow struct {
	ID              int64   `json:"id"`
	GeneralName     string  `json:"general_name"`
	Type            string  `json:"type"`
	SupplierName    string  `json:"supplier_name,omitempty"`
	ReceiverID      int64   `json:"receiver_id,omitempty"`
	ReceiverName    string  `json:"receiver_name,omitempty"`
	RegionName      string  `json:"region_name,omitempty"`
	Status          string  `json:"status"`
	StatusName      string  `json:"status_name,omitempty"`
	StatusColor     string  `json:"status_color,omitempty"`
	CargoReadyAt    string  `json:"cargo_ready_at,omitempty"`
	CreatedAt       string  `json:"created_at,omitempty"`
	PositionCount   int     `json:"position_count"`
	TenderAmountUSD float64 `json:"tender_amount_usd"`
	TenderAmountCNY float64 `json:"tender_amount_cny"`
	SpentUSD        float64 `json:"spent_usd"`
	SpentCNY        float64 `json:"spent_cny"`
	DiffUSD         float64 `json:"diff_usd"`
	DiffCNY         float64 `json:"diff_cny"`
}

type ZayavkaReportSummary struct {
	Count     int     `json:"count"`
	TenderUSD float64 `json:"tender_usd"`
	TenderCNY float64 `json:"tender_cny"`
	SpentUSD  float64 `json:"spent_usd"`
	SpentCNY  float64 `json:"spent_cny"`
	DiffUSD   float64 `json:"diff_usd"`
	DiffCNY   float64 `json:"diff_cny"`
}

type ZayavkaReportResponse struct {
	Items   []ZayavkaReportRow   `json:"items"`
	Summary ZayavkaReportSummary `json:"summary"`
}

// ZayavkaCostBreakdown — chiqimning tarkibi: ombor to'lovi, agent xizmati, qo'shimcha xarajat.
type ZayavkaCostBreakdown struct {
	WarehouseUSD float64 `json:"warehouse_usd"`
	WarehouseCNY float64 `json:"warehouse_cny"`
	AgentUSD     float64 `json:"agent_usd"`
	AgentCNY     float64 `json:"agent_cny"`
	ExtraUSD     float64 `json:"extra_usd"`
	ExtraCNY     float64 `json:"extra_cny"`
	TotalUSD     float64 `json:"total_usd"`
	TotalCNY     float64 `json:"total_cny"`
}

func (b *ZayavkaCostBreakdown) Add(other ZayavkaCostBreakdown) {
	b.WarehouseUSD += other.WarehouseUSD
	b.WarehouseCNY += other.WarehouseCNY
	b.AgentUSD += other.AgentUSD
	b.AgentCNY += other.AgentCNY
	b.ExtraUSD += other.ExtraUSD
	b.ExtraCNY += other.ExtraCNY
	b.TotalUSD += other.TotalUSD
	b.TotalCNY += other.TotalCNY
}

// ZayavkaReportCostLine — bitta cargo_unit_costs yozuvi (tashish yoki ichki transfer ulushi).
type ZayavkaReportCostLine struct {
	ID              int64   `json:"id"`
	CargoItemID     int64   `json:"cargo_item_id"`
	CargoName       string  `json:"cargo_name"`
	CargoModel      string  `json:"cargo_model,omitempty"`
	MeasurementUnit string  `json:"measurement_unit,omitempty"`
	Kind            string  `json:"kind"` // tracking | transfer
	SourceID        int64   `json:"source_id"`
	CarNumber       string  `json:"car_number,omitempty"`
	LoadingDate     string  `json:"loading_date,omitempty"`
	AgentName       string  `json:"agent_name,omitempty"`
	WarehouseName   string  `json:"warehouse_name,omitempty"`
	ShippedQuantity float64 `json:"shipped_quantity"`
	UnitCostUSD     float64 `json:"unit_cost_usd"`
	UnitCostCNY     float64 `json:"unit_cost_cny"`
	CreatedAt       string  `json:"created_at,omitempty"`
	ZayavkaCostBreakdown
}

type ZayavkaReportPosition struct {
	CargoItemID       int64   `json:"cargo_item_id"`
	Name              string  `json:"name"`
	Model             string  `json:"model,omitempty"`
	Batch             string  `json:"batch,omitempty"`
	MeasurementUnit   string  `json:"measurement_unit,omitempty"`
	Quantity          float64 `json:"quantity"`
	ShippedQuantity   float64 `json:"shipped_quantity"`
	Weight            float64 `json:"weight"`
	VolumeM3          float64 `json:"volume_m3"`
	LocationStatus    string  `json:"location_status,omitempty"`
	AvgUnitCostUSD    float64 `json:"avg_unit_cost_usd"`
	AvgUnitCostCNY    float64 `json:"avg_unit_cost_cny"`
	CostLineCount     int     `json:"cost_line_count"`
	ZayavkaCostBreakdown
}

type ZayavkaReportDetail struct {
	Zayavka   Zayavka                 `json:"zayavka"`
	Positions []ZayavkaReportPosition `json:"positions"`
	Lines     []ZayavkaReportCostLine `json:"lines"`
	Totals    ZayavkaCostBreakdown    `json:"totals"`
	DiffUSD   float64                 `json:"diff_usd"`
	DiffCNY   float64                 `json:"diff_cny"`
}
