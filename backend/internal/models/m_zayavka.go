package models

type Zayavka struct {
	ID                     int64   `json:"id"`
	GeneralName            string  `json:"general_name"`
	Type                   string  `json:"type"`
	Quantity               int     `json:"quantity"`
	Weight                 float64 `json:"weight"`
	VolumeLength           float64 `json:"volume_length"`
	VolumeWidth            float64 `json:"volume_width"`
	VolumeHeight           float64 `json:"volume_height"`
	VolumeM3               float64 `json:"volume_m3"`
	TenderAmountUSD        float64 `json:"tender_amount_usd"`
	TenderAmountCNY        float64 `json:"tender_amount_cny"`
	CargoReadyAt           string  `json:"cargo_ready_at,omitempty"`
	SupplierID             int64   `json:"supplier_id,omitempty"`
	SupplierName           string  `json:"supplier_name,omitempty"`
	ReceiverID             int64   `json:"receiver_id,omitempty"`
	ReceiverName           string  `json:"receiver_name,omitempty"`
	RegionID               int64   `json:"region_id,omitempty"`
	RegionName             string  `json:"region_name,omitempty"`
	Status                 string  `json:"status"`
	StatusName             string  `json:"status_name,omitempty"`
	StatusColor            string  `json:"status_color,omitempty"`
	StatusLoadRule         string  `json:"status_load_rule,omitempty"`
	LoadedQuantity         float64 `json:"loaded_quantity"`
	TotalCargoItems        int     `json:"total_cargo_items,omitempty"`
	LoadedCargoItems       int     `json:"loaded_cargo_items,omitempty"`
	AcceptedCargoItems     int     `json:"accepted_cargo_items,omitempty"`
	PlannedCargoQuantity   float64 `json:"planned_cargo_quantity,omitempty"`
	ShippedCargoQuantity   float64 `json:"shipped_cargo_quantity,omitempty"`
	AcceptedCargoQuantity  float64 `json:"accepted_cargo_quantity,omitempty"`
	InTransitIchkiQuantity float64 `json:"in_transit_ichki_quantity,omitempty"`
	AcceptedIchkiQuantity  float64 `json:"accepted_ichki_quantity,omitempty"`
	HasOpenException       bool    `json:"has_open_exception,omitempty"`
	LoadingStartedAt       string  `json:"loading_started_at,omitempty"`
	LoadingCompletedAt     string  `json:"loading_completed_at,omitempty"`
	Active                 bool    `json:"active"`
	CreatedBy              int64   `json:"created_by,omitempty"`
	CreatedAt              string  `json:"created_at,omitempty"`
}

type ZayavkaVehicleDocument struct {
	ID        int64  `json:"id,omitempty"`
	RamNumber string `json:"ram_number"`
}

type ZayavkaCargoItem struct {
	ID                  int64   `json:"id,omitempty"`
	Name                string  `json:"name"`
	Model               string  `json:"model,omitempty"`
	Quantity            float64 `json:"quantity"`
	Weight              float64 `json:"weight"`
	VolumeM3            float64 `json:"volume_m3"`
	TotalCostUSD        float64 `json:"total_cost_usd,omitempty"`
	TotalCostCNY        float64 `json:"total_cost_cny,omitempty"`
	AvgUnitCostUSD      float64 `json:"avg_unit_cost_usd,omitempty"`
	AvgUnitCostCNY      float64 `json:"avg_unit_cost_cny,omitempty"`
	MeasurementUnitID   int64   `json:"measurement_unit_id"`
	MeasurementUnit     string  `json:"measurement_unit,omitempty"`
	Batch               string  `json:"batch,omitempty"`
	LoadedTrackingID    int64   `json:"loaded_tracking_id,omitempty"`
	CarNumber           string  `json:"car_number,omitempty"`
	LoadingDate         string  `json:"loading_date,omitempty"`
	HasOpenException    bool    `json:"has_open_exception,omitempty"`
	OpenExceptionCodes  string  `json:"open_exception_codes,omitempty"`
	LocationStatus      string  `json:"location_status,omitempty"`
	WarehouseID         int64   `json:"warehouse_id,omitempty"`
	WarehouseName       string  `json:"warehouse_name,omitempty"`
	WarehouseType       string  `json:"warehouse_type,omitempty"`
	TashqiWarehouseName string  `json:"tashqi_warehouse_name,omitempty"`
	TashqiRequiredQty   float64 `json:"tashqi_required_quantity"`
	TashqiActualQty     float64 `json:"tashqi_actual_quantity"`
	IchkiWarehouseName  string  `json:"ichki_warehouse_name,omitempty"`
	IchkiRequiredQty    float64 `json:"ichki_required_quantity"`
	IchkiActualQty      float64 `json:"ichki_actual_quantity"`
	ShippedQuantity     float64 `json:"shipped_quantity"`
	RemainingQuantity   float64 `json:"remaining_quantity"`
}

type ZayavkaCargoTrackingDetail struct {
	ID              int64   `json:"id"`
	CarNumber       string  `json:"car_number,omitempty"`
	LoadingDate     string  `json:"loading_date,omitempty"`
	AgentID         int64   `json:"agent_id,omitempty"`
	AgentName       string  `json:"agent_name,omitempty"`
	WarehouseID     int64   `json:"warehouse_id,omitempty"`
	WarehouseName   string  `json:"warehouse_name,omitempty"`
	ShippedQuantity float64 `json:"shipped_quantity,omitempty"`
	LoadStatus      string  `json:"load_status,omitempty"`
}

type ZayavkaCargoWarehouseDetail struct {
	Warehouse    Warehouse                    `json:"warehouse"`
	BalanceItem  *WarehouseBalanceItem        `json:"balance_item,omitempty"`
	KirimHistory []WarehouseKirimHistoryItem  `json:"kirim_history"`
	Exceptions   []WarehouseException         `json:"exceptions"`
	Transfers    []BalanceTransferHistoryItem `json:"transfers"`
}

type ZayavkaCargoItemDetail struct {
	CargoItem  ZayavkaCargoItem             `json:"cargo_item"`
	Tracking   *ZayavkaCargoTrackingDetail  `json:"tracking,omitempty"`
	Tashqi     *ZayavkaCargoWarehouseDetail `json:"tashqi,omitempty"`
	Ichki      *ZayavkaCargoWarehouseDetail `json:"ichki,omitempty"`
	Exceptions []WarehouseException         `json:"exceptions"`
}

type ZayavkaCargoItemInput struct {
	ID                int64   `json:"id,omitempty"`
	Name              string  `json:"name" binding:"required"`
	Model             string  `json:"model"`
	Quantity          float64 `json:"quantity" binding:"required,gt=0"`
	Weight            float64 `json:"weight" binding:"required,gte=0"`
	VolumeM3          float64 `json:"volume_m3" binding:"required,gte=0"`
	MeasurementUnitID int64   `json:"measurement_unit_id" binding:"required"`
	Batch             string  `json:"batch"`
}

type CreateZayavkaRequest struct {
	GeneralName      string                  `json:"general_name" binding:"required"`
	Type             string                  `json:"type" binding:"required"`
	SupplierName     string                  `json:"supplier_name" binding:"required"`
	ReceiverName     string                  `json:"receiver_name" binding:"required"`
	RegionID         int64                   `json:"region_id" binding:"required"`
	Quantity         int                     `json:"quantity" binding:"required,min=1"`
	Weight           float64                 `json:"weight" binding:"required,gte=0"`
	VolumeLength     float64                 `json:"volume_length" binding:"gte=0"`
	VolumeWidth      float64                 `json:"volume_width" binding:"gte=0"`
	VolumeHeight     float64                 `json:"volume_height" binding:"gte=0"`
	VolumeM3         float64                 `json:"volume_m3" binding:"gte=0"`
	TenderAmountUSD  float64                 `json:"tender_amount_usd" binding:"gte=0"`
	TenderAmountCNY  float64                 `json:"tender_amount_cny" binding:"gte=0"`
	CargoReadyAt     string                  `json:"cargo_ready_at" binding:"required"`
	VehicleDocuments []string                `json:"vehicle_documents"`
	CargoItems       []ZayavkaCargoItemInput `json:"cargo_items"`
}

type MeasurementUnit struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	ShortName string `json:"short_name"`
	CreatedAt string `json:"created_at,omitempty"`
}

type CreateMeasurementUnitRequest struct {
	Name      string `json:"name" binding:"required"`
	ShortName string `json:"short_name" binding:"required"`
}

type YurType struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	CreatedAt string `json:"created_at,omitempty"`
}

type CreateYurTypeRequest struct {
	Name string `json:"name" binding:"required"`
}

type Supplier struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	CreatedAt string `json:"created_at,omitempty"`
}

type CreateSupplierRequest struct {
	Name string `json:"name" binding:"required"`
}

type Receiver struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	CreatedAt string `json:"created_at,omitempty"`
}

type CreateReceiverRequest struct {
	Name string `json:"name" binding:"required"`
}

type Warehouse struct {
	ID               int64  `json:"id"`
	Name             string `json:"name"`
	WarehouseType    string `json:"warehouse_type,omitempty"`
	BalanceItemCount int    `json:"balance_item_count,omitempty"`
	CreatedAt        string `json:"created_at,omitempty"`
}

const (
	WarehouseTypeTashqi  = "tashqi"
	WarehouseTypeIchki   = "ichki"
	WarehouseTypeTranzit = "tranzit"
)

type CreateWarehouseRequest struct {
	Name          string `json:"name" binding:"required"`
	WarehouseType string `json:"warehouse_type"`
}

type WarehouseCargoItem struct {
	ID                int64   `json:"id"`
	Name              string  `json:"name"`
	Model             string  `json:"model,omitempty"`
	Quantity          float64 `json:"quantity"`
	PlannedQuantity   float64 `json:"planned_quantity,omitempty"`
	ShippedQuantity   float64 `json:"shipped_quantity,omitempty"`
	AcceptedQuantity  float64 `json:"accepted_quantity,omitempty"`
	RejectedQuantity  float64 `json:"rejected_quantity,omitempty"`
	RemainingQuantity float64 `json:"remaining_quantity,omitempty"`
	MeasurementUnit   string  `json:"measurement_unit,omitempty"`
	Batch             string  `json:"batch,omitempty"`
	ZayavkaID         int64   `json:"zayavka_id"`
	ZayavkaName       string  `json:"zayavka_name,omitempty"`
	TrackingID        int64   `json:"tracking_id"`
	CarNumber         string  `json:"car_number,omitempty"`
	LoadingDate       string  `json:"loading_date,omitempty"`
	Accepted          bool    `json:"accepted,omitempty"`
	IsComplete        bool    `json:"is_complete,omitempty"`
	AcceptedAt        string  `json:"accepted_at,omitempty"`
}

type AcceptWarehouseKirimRequest struct {
	CargoItemID      int64   `json:"cargo_item_id" binding:"required"`
	ReceivedQuantity float64 `json:"received_quantity" binding:"required,gt=0"`
	AcceptedQuantity float64 `json:"accepted_quantity" binding:"gte=0"`
	RejectedQuantity float64 `json:"rejected_quantity" binding:"gte=0"`
	AmountUSD        float64 `json:"amount_usd" binding:"gte=0"`
	UsdCnyRate       float64 `json:"usd_cny_rate" binding:"gte=0"`
	ExceptionCode    string  `json:"exception_code"`
	Comment          string  `json:"comment"`
}

type WarehouseBalanceItem struct {
	ID                int64   `json:"id"`
	CargoItemID       int64   `json:"cargo_item_id,omitempty"`
	Name              string  `json:"name"`
	Model             string  `json:"model,omitempty"`
	Quantity          float64 `json:"quantity"`
	ShippedQuantity   float64 `json:"shipped_quantity,omitempty"`
	AcceptedQuantity  float64 `json:"accepted_quantity,omitempty"`
	AvailableQuantity float64 `json:"available_quantity"`
	InTransitQuantity float64 `json:"in_transit_quantity"`
	MeasurementUnit   string  `json:"measurement_unit,omitempty"`
	Batch             string  `json:"batch,omitempty"`
	ZayavkaID         int64   `json:"zayavka_id"`
	ZayavkaName       string  `json:"zayavka_name,omitempty"`
	TrackingID        int64   `json:"tracking_id"`
	Status            string  `json:"status"`
	HasOpenException  bool    `json:"has_open_exception,omitempty"`
	Weight            float64 `json:"weight,omitempty"`
	VolumeM3          float64 `json:"volume_m3,omitempty"`
	PlannedQuantity   float64 `json:"planned_quantity,omitempty"`
	TotalCostUSD      float64 `json:"total_cost_usd,omitempty"`
	AvgUnitCostUSD    float64 `json:"avg_unit_cost_usd,omitempty"`
	AvgUnitCostCNY    float64 `json:"avg_unit_cost_cny,omitempty"`
	CreatedAt         string  `json:"created_at,omitempty"`
}

type BalanceTrackingInfo struct {
	ID            int64  `json:"id"`
	CarNumber     string `json:"car_number,omitempty"`
	LoadingDate   string `json:"loading_date,omitempty"`
	AgentID       int64  `json:"agent_id,omitempty"`
	AgentName     string `json:"agent_name,omitempty"`
	WarehouseID   int64  `json:"warehouse_id,omitempty"`
	WarehouseName string `json:"warehouse_name,omitempty"`
}

type BalanceTransferHistoryItem struct {
	TransferID        int64   `json:"transfer_id"`
	FromWarehouseID   int64   `json:"from_warehouse_id"`
	FromWarehouseName string  `json:"from_warehouse_name,omitempty"`
	ToWarehouseID     int64   `json:"to_warehouse_id"`
	ToWarehouseName   string  `json:"to_warehouse_name,omitempty"`
	CarNumber         string  `json:"car_number,omitempty"`
	LoadingDate       string  `json:"loading_date,omitempty"`
	DriverName        string  `json:"driver_name,omitempty"`
	Status            string  `json:"status"`
	ShippedQuantity   float64 `json:"shipped_quantity"`
	ReceivedQuantity  float64 `json:"received_quantity"`
	AcceptedQuantity  float64 `json:"accepted_quantity"`
	RejectedQuantity  float64 `json:"rejected_quantity"`
	IsComplete        bool    `json:"is_complete"`
	CreatedAt         string  `json:"created_at,omitempty"`
}

type WarehouseBalanceItemDetail struct {
	Warehouse     Warehouse                    `json:"warehouse"`
	BalanceItem   WarehouseBalanceItem         `json:"balance_item"`
	Tracking      *BalanceTrackingInfo         `json:"tracking,omitempty"`
	KirimHistory  []WarehouseKirimHistoryItem  `json:"kirim_history"`
	Exceptions    []WarehouseException         `json:"exceptions"`
	Transfers     []BalanceTransferHistoryItem `json:"transfers"`
	ChiqimHistory []WarehouseChiqimHistoryItem `json:"chiqim_history"`
	CostSummary   CargoCostSummary             `json:"cost_summary"`
	UnitCosts     []CargoUnitCost              `json:"unit_costs"`
}

type CargoCostSummary struct {
	TotalCostUSD   float64 `json:"total_cost_usd"`
	TotalCostCNY   float64 `json:"total_cost_cny"`
	AvgUnitCostUSD float64 `json:"avg_unit_cost_usd"`
	AvgUnitCostCNY float64 `json:"avg_unit_cost_cny"`
	Quantity       float64 `json:"quantity"`
}

type WarehouseKirimHistoryItem struct {
	ID               int64   `json:"id"`
	KirimItemID      int64   `json:"kirim_item_id,omitempty"`
	WarehouseID      int64   `json:"warehouse_id,omitempty"`
	WarehouseName    string  `json:"warehouse_name,omitempty"`
	CargoItemID      int64   `json:"cargo_item_id,omitempty"`
	Name             string  `json:"name"`
	Model            string  `json:"model,omitempty"`
	Quantity         float64 `json:"quantity"`
	MeasurementUnit  string  `json:"measurement_unit,omitempty"`
	Batch            string  `json:"batch,omitempty"`
	ZayavkaID        int64   `json:"zayavka_id"`
	ZayavkaName      string  `json:"zayavka_name,omitempty"`
	RegionID         int64   `json:"region_id,omitempty"`
	RegionName       string  `json:"region_name,omitempty"`
	TrackingID       int64   `json:"tracking_id"`
	CarNumber        string  `json:"car_number,omitempty"`
	LoadingDate      string  `json:"loading_date,omitempty"`
	AgentID          int64   `json:"agent_id,omitempty"`
	AgentName        string  `json:"agent_name,omitempty"`
	AcceptedBy       string  `json:"accepted_by,omitempty"`
	AcceptedByUserID int64   `json:"accepted_by_user_id,omitempty"`
	AcceptedAt       string  `json:"accepted_at,omitempty"`
	PlannedQuantity  float64 `json:"planned_quantity,omitempty"`
	ShippedQuantity  float64 `json:"shipped_quantity,omitempty"`
	ReceivedQuantity float64 `json:"received_quantity,omitempty"`
	AcceptedQuantity float64 `json:"accepted_quantity,omitempty"`
	RejectedQuantity float64 `json:"rejected_quantity,omitempty"`
	ExceptionCode    string  `json:"exception_code,omitempty"`
	Comment          string  `json:"comment,omitempty"`
}

type WarehouseChiqimLineInput struct {
	BalanceItemID      int64   `json:"balance_item_id" binding:"required"`
	DispatchedQuantity float64 `json:"dispatched_quantity" binding:"required,gt=0"`
	Comment            string  `json:"comment"`
}

// AcceptWarehouseChiqimRequest — bitta GDN. Lines bo'sh bo'lsa BalanceItemID/DispatchedQuantity
// bitta qator sifatida ishlatiladi (eski format). Ichki ombor uchun ReceiverID va CarNumber majburiy.
type AcceptWarehouseChiqimRequest struct {
	BalanceItemID      int64                      `json:"balance_item_id"`
	DispatchedQuantity float64                    `json:"dispatched_quantity"`
	RecipientName      string                     `json:"recipient_name"`
	Comment            string                     `json:"comment"`
	ReceiverID         int64                      `json:"receiver_id"`
	TruckID            int64                      `json:"truck_id"`
	CarNumber          string                     `json:"car_number"`
	DriverName         string                     `json:"driver_name"`
	DriverPhone        string                     `json:"driver_phone"`
	Lines              []WarehouseChiqimLineInput `json:"lines" binding:"omitempty,dive"`
}

// NormalizedLines eski bitta-qatorli formatni Lines ga aylantiradi.
func (r AcceptWarehouseChiqimRequest) NormalizedLines() []WarehouseChiqimLineInput {
	if len(r.Lines) > 0 {
		return r.Lines
	}
	if r.BalanceItemID <= 0 {
		return nil
	}
	return []WarehouseChiqimLineInput{{
		BalanceItemID:      r.BalanceItemID,
		DispatchedQuantity: r.DispatchedQuantity,
		Comment:            r.Comment,
	}}
}

type WarehouseChiqimHistoryItem struct {
	ID                 int64   `json:"id"`
	BalanceItemID      int64   `json:"balance_item_id,omitempty"`
	WarehouseID        int64   `json:"warehouse_id,omitempty"`
	WarehouseName      string  `json:"warehouse_name,omitempty"`
	CargoItemID        int64   `json:"cargo_item_id,omitempty"`
	Name               string  `json:"name"`
	Model              string  `json:"model,omitempty"`
	DispatchedQuantity float64 `json:"dispatched_quantity"`
	BalanceAfter       float64 `json:"balance_after,omitempty"`
	MeasurementUnit    string  `json:"measurement_unit,omitempty"`
	Batch              string  `json:"batch,omitempty"`
	ZayavkaID          int64   `json:"zayavka_id"`
	ZayavkaName        string  `json:"zayavka_name,omitempty"`
	RegionID           int64   `json:"region_id,omitempty"`
	RegionName         string  `json:"region_name,omitempty"`
	TrackingID         int64   `json:"tracking_id"`
	CarNumber          string  `json:"car_number,omitempty"`
	LoadingDate        string  `json:"loading_date,omitempty"`
	RecipientName      string  `json:"recipient_name,omitempty"`
	GdnID              int64   `json:"gdn_id,omitempty"`
	ReceiverID         int64   `json:"receiver_id,omitempty"`
	DispatchCarNumber  string  `json:"dispatch_car_number,omitempty"`
	DriverName         string  `json:"driver_name,omitempty"`
	DriverPhone        string  `json:"driver_phone,omitempty"`
	DispatchedBy       string  `json:"dispatched_by,omitempty"`
	DispatchedByUserID int64   `json:"dispatched_by_user_id,omitempty"`
	DispatchedAt       string  `json:"dispatched_at,omitempty"`
	Comment            string  `json:"comment,omitempty"`
}

const (
	WarehouseBalanceStatusOmborda     = "omborda"
	WarehouseBalanceStatusYoldaIchki  = "yolda_ichki"
	WarehouseBalanceStatusChiqarilgan = "chiqarilgan"
)

type Agent struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	AgentType string `json:"agent_type"`
	CreatedAt string `json:"created_at,omitempty"`
}

const (
	AgentTypeTracking = "tracking"
	AgentTypeTransfer = "transfer"
)

type CreateAgentRequest struct {
	Name      string `json:"name" binding:"required"`
	AgentType string `json:"agent_type" binding:"required"`
}

type Region struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	CreatedAt string `json:"created_at,omitempty"`
}

type CreateRegionRequest struct {
	Name string `json:"name" binding:"required"`
}
