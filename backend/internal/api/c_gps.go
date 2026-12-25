package api

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
)

type gpsPoint struct {
	IMEI         string                `json:"imei"`
	DeviceName   string                `json:"device_name"`
	Lat          *float64              `json:"lat"`
	Lng          *float64              `json:"lng"`
	Online       bool                  `json:"online"`
	LastFixAt    *time.Time            `json:"last_fix_at"`
	LastSpeed    *int                  `json:"last_speed"`
	LastSeen     time.Time             `json:"last_seen"`
	ACC          *bool                 `json:"acc"`
	VoltageLevel *int                  `json:"voltage_level"`
	ExtVoltage   *float64              `json:"ext_voltage"`
	GSMSignal    *int                  `json:"gsm_signal"`
	LastAlarm    *string               `json:"last_alarm"`
	LastAlarmAt  *time.Time            `json:"last_alarm_at"`
	Assignment   *models.GpsAssignment `json:"assignment"`
}

// GpsLocations o'z serverimizga (GT06) ulangan barcha qurilmalarning oxirgi holatini qaytaradi
// (GPS fix hali bo'lmagan qurilmada lat/lng null). Qurilma ochiq reysga biriktirilgan bo'lsa
// assignment to'ldiriladi.
func (s *ServerModel) GpsLocations(c *gin.Context) {
	ctx := c.Request.Context()
	items, err := s.Store.Repo().ListGpsDevices(ctx)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	assignments, err := s.Store.Repo().ListOpenGpsAssignments(ctx)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	s.markGpsOnline(items)

	points := make([]gpsPoint, 0, len(items))
	for _, d := range items {
		p := gpsPoint{
			IMEI:         d.IMEI,
			DeviceName:   d.IMEI,
			Lat:          d.LastLat,
			Lng:          d.LastLng,
			Online:       d.Online,
			LastFixAt:    d.LastFixAt,
			LastSpeed:    d.LastSpeed,
			LastSeen:     d.LastSeen,
			ACC:          d.ACC,
			VoltageLevel: d.VoltageLevel,
			ExtVoltage:   d.ExtVoltage,
			GSMSignal:    d.GSMSignal,
			LastAlarm:    d.LastAlarm,
			LastAlarmAt:  d.LastAlarmAt,
		}
		if a, ok := assignments[d.IMEI]; ok {
			p.Assignment = &a
		}
		points = append(points, p)
	}
	c.JSON(http.StatusOK, gin.H{"devices": points, "total_devices": len(items)})
}

// GpsZayavka zayavkaga biriktirilgan GPS qurilmalar yo'lini (biriktirilgandan oxirgi holatgacha) qaytaradi.
func (s *ServerModel) GpsZayavka(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}
	tracks, err := s.Store.Repo().ListZayavkaGpsTracks(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	s.respondGpsTracks(c, tracks)
}

// GpsTracking trackingga biriktirilgan GPS qurilmalar yo'lini (biriktirilgandan oxirgi holatgacha) qaytaradi.
func (s *ServerModel) GpsTracking(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}
	tracks, err := s.Store.Repo().ListTrackingGpsTracks(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	s.respondGpsTracks(c, tracks)
}

// respondGpsTracks yo'llarni online holati bilan birga JSON qilib qaytaradi.
func (s *ServerModel) respondGpsTracks(c *gin.Context, tracks []models.GpsAssignment) {
	devices, err := s.Store.Repo().ListGpsDevices(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	s.markGpsOnline(devices)
	online := make(map[string]bool, len(devices))
	for _, d := range devices {
		online[d.IMEI] = d.Online
	}
	type track struct {
		models.GpsAssignment
		Online bool `json:"online"`
	}
	out := make([]track, 0, len(tracks))
	for _, t := range tracks {
		out = append(out, track{GpsAssignment: t, Online: t.EndedAt == nil && online[t.IMEI]})
	}
	c.JSON(http.StatusOK, gin.H{"tracks": out})
}

// markGpsOnline hozir ulangan yoki yaqinda paket yuborgan qurilmalarni online deb belgilaydi.
func (s *ServerModel) markGpsOnline(items []models.GpsDevice) {
	connected := map[string]bool{}
	if s.GT06 != nil {
		for _, imei := range s.GT06.Connected() {
			connected[imei] = true
		}
	}
	for i := range items {
		items[i].Online = connected[items[i].IMEI] || time.Since(items[i].LastSeen) < gpsOnlineWindow
	}
}
