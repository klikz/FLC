package models

import "time"

// GpsTcpPoint — GT06 TCP server orqali kelgan bitta nuqta.
type GpsTcpPoint struct {
	IMEI       string
	Lat        float64
	Lng        float64
	DeviceTime time.Time
	Speed      int
	Course     int
	Satellites int
	ACC        *bool
	MCC        int
	MNC        int
	LAC        int
	CellID     int
	Mileage    *uint32 // metr
	Retransmit bool
}

// GpsDeviceStatus — heartbeat/alarm paketidagi qurilma holati.
type GpsDeviceStatus struct {
	TerminalInfo int
	VoltageLevel int
	ExtVoltage   *float64
	GSMSignal    int
	ACC          bool
	AlarmCode    int
}

// GpsAlarm — qurilmadan kelgan alarm.
type GpsAlarm struct {
	IMEI         string
	Alarm        string
	AlarmCode    int
	TerminalInfo int
	Lat          *float64
	Lng          *float64
	DeviceTime   *time.Time
}

// GpsDevice — o'zimizning serverga ulangan qurilma (gps_devices).
type GpsDevice struct {
	IMEI         string     `json:"imei"`
	FirstSeen    time.Time  `json:"first_seen"`
	LastSeen     time.Time  `json:"last_seen"`
	LastLogin    *time.Time `json:"last_login"`
	RemoteAddr   *string    `json:"remote_addr"`
	LastLat      *float64   `json:"last_lat"`
	LastLng      *float64   `json:"last_lng"`
	LastSpeed    *int       `json:"last_speed"`
	LastFixAt    *time.Time `json:"last_fix_at"`
	ACC          *bool      `json:"acc"`
	VoltageLevel *int       `json:"voltage_level"`
	ExtVoltage   *float64   `json:"ext_voltage"`
	GSMSignal    *int       `json:"gsm_signal"`
	LastAlarm    *string    `json:"last_alarm"`
	LastAlarmAt  *time.Time `json:"last_alarm_at"`
	Online       bool       `json:"online"`
}

// GpsTrackPoint — reysga biriktirilgan qurilmaning bitta nuqtasi (gps_track_points).
type GpsTrackPoint struct {
	Lat        float64   `json:"lat"`
	Lng        float64   `json:"lng"`
	Speed      *int      `json:"speed"`
	RecordedAt time.Time `json:"recorded_at"`
}

// GpsAssignment — qurilmaning tracking yoki ichki chiqim reysiga biriktirilishi.
type GpsAssignment struct {
	ID           int64           `json:"id"`
	IMEI         string          `json:"imei"`
	TripKind     string          `json:"trip_kind"`
	TripID       int64           `json:"trip_id"`
	CarNumber    string          `json:"car_number"`
	StartedAt    time.Time       `json:"started_at"`
	EndedAt      *time.Time      `json:"ended_at"`
	ZayavkaIDs   []int64         `json:"zayavka_ids"`
	ZayavkaNames []string        `json:"zayavka_names"`
	Points       []GpsTrackPoint `json:"points,omitempty"`
}
