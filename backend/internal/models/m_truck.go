package models

const (
	TruckTripKindTracking = "tracking"
	TruckTripKindTransfer = "transfer"
)

type Truck struct {
	ID          int64               `json:"id"`
	PlateNumber string              `json:"plate_number"`
	DriverName  string              `json:"driver_name"`
	DriverPhone string              `json:"driver_phone"`
	TruckModel  string              `json:"truck_model"`
	Note        string              `json:"note"`
	AvgRating   float64             `json:"avg_rating"`
	RatedTrips  int                 `json:"rated_trips"`
	TripCount   int                 `json:"trip_count"`
	Restored    bool                `json:"restored,omitempty"`
	Files       map[string][]string `json:"files,omitempty"`
	CreatedAt   string              `json:"created_at,omitempty"`
	UpdatedAt   string              `json:"updated_at,omitempty"`
}

type SaveTruckRequest struct {
	PlateNumber string `json:"plate_number" binding:"required"`
	DriverName  string `json:"driver_name" binding:"required"`
	DriverPhone string `json:"driver_phone"`
	TruckModel  string `json:"truck_model"`
	Note        string `json:"note"`
}

type TruckTrip struct {
	Kind                string  `json:"kind"`
	ID                  int64   `json:"id"`
	TruckID             int64   `json:"truck_id,omitempty"`
	PlateNumber         string  `json:"plate_number"`
	DriverName          string  `json:"driver_name"`
	DriverPhone         string  `json:"driver_phone,omitempty"`
	FromName            string  `json:"from_name,omitempty"`
	ToName              string  `json:"to_name,omitempty"`
	AgentName           string  `json:"agent_name,omitempty"`
	LoadingDate         string  `json:"loading_date"`
	ExpectedArrivalDate string  `json:"expected_arrival_date,omitempty"`
	ArrivedAt           string  `json:"arrived_at,omitempty"`
	AmountUSD           float64 `json:"amount_usd"`
	AmountCNY           float64 `json:"amount_cny"`
	Currency            string  `json:"currency,omitempty"`
	Rating              int     `json:"rating,omitempty"`
	RatingComment       string  `json:"rating_comment"`
	RatedByUsername     string  `json:"rated_by_username,omitempty"`
	RatedAt             string  `json:"rated_at,omitempty"`
}

type TruckTripFilter struct {
	DateFrom   string
	DateTo     string
	TruckID    int64
	DriverName string
	Rated      string // "", "yes", "no"
}

type TruckTripSummary struct {
	TripCount    int     `json:"trip_count"`
	RatedCount   int     `json:"rated_count"`
	UnratedCount int     `json:"unrated_count"`
	AvgRating    float64 `json:"avg_rating"`
}

// RateTripRequest: Rating nil yoki 0 — bahoni olib tashlash; izoh alohida saqlanadi.
type RateTripRequest struct {
	Rating  *int    `json:"rating"`
	Comment *string `json:"comment"`
}

type UpdateTripArrivalRequest struct {
	ArrivedAt string `json:"arrived_at"` // YYYY-MM-DD; bo'sh — tozalash
}
