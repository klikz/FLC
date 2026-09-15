package models

type UzbekistanTruckSettings struct {
	MaxWeightKg float64 `json:"max_weight_kg"`
	MaxVolumeM3 float64 `json:"max_volume_m3"`
	UpdatedAt   string  `json:"updated_at,omitempty"`
}

type UpdateUzbekistanTruckSettingsRequest struct {
	MaxWeightKg float64 `json:"max_weight_kg" binding:"required,gt=0"`
	MaxVolumeM3 float64 `json:"max_volume_m3" binding:"required,gt=0"`
}

const (
	TruckProfileUzb   = "uzb"
	TruckProfileChina = "china"
)
