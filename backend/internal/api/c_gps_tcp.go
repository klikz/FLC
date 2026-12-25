package api

import (
	"context"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/gt06"
	"logistics-backend/internal/logger"
	"logistics-backend/internal/models"
	"logistics-backend/internal/store"
)

// gpsOnlineWindow — shu vaqt ichida paket kelgan qurilma "online" hisoblanadi
// (heartbeat har 3 daqiqada keladi).
const gpsOnlineWindow = 5 * time.Minute

// gpsTCPSink GT06 serveridan kelgan ma'lumotni DB ga yozadi.
type gpsTCPSink struct {
	repo *store.Repo
}

func (g gpsTCPSink) DeviceLogin(ctx context.Context, imei, remoteAddr string) error {
	return g.repo.TouchGpsDevice(ctx, imei, remoteAddr, true)
}

func (g gpsTCPSink) DeviceStatus(ctx context.Context, imei string, st gt06.Status) error {
	return g.repo.UpdateGpsDeviceStatus(ctx, imei, toDeviceStatus(st))
}

func (g gpsTCPSink) DevicePosition(ctx context.Context, imei string, p gt06.Position) error {
	if !p.Fixed || (p.Lat == 0 && p.Lng == 0) {
		// GPS signali yo'q: koordinata ishonchsiz, faqat faollikni qayd etamiz.
		return g.repo.TouchGpsDevice(ctx, imei, "", false)
	}
	return g.repo.SaveGpsTcpPoint(ctx, models.GpsTcpPoint{
		IMEI:       imei,
		Lat:        p.Lat,
		Lng:        p.Lng,
		DeviceTime: deviceTime(p.Time),
		Speed:      p.Speed,
		Course:     p.Course,
		Satellites: p.Satellites,
		ACC:        p.ACC,
		MCC:        p.MCC,
		MNC:        p.MNC,
		LAC:        p.LAC,
		CellID:     p.CellID,
		Mileage:    p.MileageMeter,
		Retransmit: p.Retransmit,
	})
}

func (g gpsTCPSink) DeviceAlarm(ctx context.Context, imei string, p gt06.Position, st gt06.Status) error {
	if err := g.repo.UpdateGpsDeviceStatus(ctx, imei, toDeviceStatus(st)); err != nil {
		return err
	}
	a := models.GpsAlarm{
		IMEI:         imei,
		Alarm:        gt06.AlarmName(st.AlarmCode),
		AlarmCode:    int(st.AlarmCode),
		TerminalInfo: int(st.TerminalInfo),
	}
	if p.Fixed && (p.Lat != 0 || p.Lng != 0) {
		t := deviceTime(p.Time)
		a.Lat, a.Lng, a.DeviceTime = &p.Lat, &p.Lng, &t
		if err := g.DevicePosition(ctx, imei, p); err != nil {
			return err
		}
	}
	if st.AlarmCode == 0 {
		return nil
	}
	return g.repo.SaveGpsAlarm(ctx, a)
}

func toDeviceStatus(st gt06.Status) models.GpsDeviceStatus {
	return models.GpsDeviceStatus{
		TerminalInfo: int(st.TerminalInfo),
		VoltageLevel: st.VoltageLevel,
		ExtVoltage:   st.ExtVoltage,
		GSMSignal:    st.GSMSignal,
		ACC:          st.ACC(),
		AlarmCode:    int(st.AlarmCode),
	}
}

// deviceTime qurilma vaqti noto'g'ri (masalan, GPS hali vaqtni olmagan) bo'lsa server vaqtini oladi.
func deviceTime(t time.Time) time.Time {
	now := time.Now()
	if t.Year() < 2020 || t.After(now.Add(10*time.Minute)) {
		return now
	}
	return t
}

// GpsDevices o'z serverimizga (GT06 TCP) ulangan qurilmalar holatini qaytaradi.
func (s *ServerModel) GpsDevices(c *gin.Context) {
	items, err := s.Store.Repo().ListGpsDevices(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	s.markGpsOnline(items)
	c.JSON(http.StatusOK, gin.H{"devices": items, "tcp_enabled": s.GT06 != nil})
}

const gpsCommandTimeout = 30 * time.Second

type gpsCommandRequest struct {
	IMEI    string `json:"imei"`
	Command string `json:"command"`
}

// GpsCommand ulangan qurilmaga matnli buyruq (masalan "TIMER#", "PARAM#") yuboradi va javobini qaytaradi.
func (s *ServerModel) GpsCommand(c *gin.Context) {
	if s.GT06 == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "gps tcp server is disabled"})
		return
	}
	var req gpsCommandRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid body"})
		return
	}
	req.IMEI = strings.TrimSpace(req.IMEI)
	req.Command = strings.TrimSpace(req.Command)
	if req.IMEI == "" || !validGpsCommand(req.Command) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "imei and command (ASCII, ends with #, max 100) required"})
		return
	}

	s.sendGpsCommand(c, req.IMEI, req.Command)
}

// sendGpsCommand qurilmaga buyruq yuborib javobini (yoki xatoni) HTTP javob sifatida qaytaradi.
func (s *ServerModel) sendGpsCommand(c *gin.Context, imei, command string) {
	log := logger.FromContext(c)
	ctx, cancel := context.WithTimeout(c.Request.Context(), gpsCommandTimeout)
	defer cancel()
	reply, err := s.GT06.Request(ctx, imei, command)
	switch {
	case errors.Is(err, gt06.ErrNotConnected):
		c.JSON(http.StatusConflict, gin.H{"error": "device not connected"})
		return
	case errors.Is(err, context.DeadlineExceeded):
		log.Warn().Str("imei", imei).Str("command", command).Msg("gps command timeout")
		c.JSON(http.StatusGatewayTimeout, gin.H{"error": "device did not reply"})
		return
	case err != nil:
		c.Set("error", err)
		c.JSON(http.StatusBadGateway, gin.H{"error": "command send failed"})
		return
	}
	log.Info().Str("imei", imei).Str("command", command).Str("reply", reply).Msg("gps command")
	c.JSON(http.StatusOK, gin.H{"imei": imei, "command": command, "reply": reply})
}

const (
	gpsEcoMinMinutes = 1
	gpsEcoMaxMinutes = 720
)

type gpsEcoRequest struct {
	IMEI    string `json:"imei"`
	Minutes int    `json:"minutes"`
}

// gpsEcoCommand interval (eco) rejim buyrug'i: qurilma har N daqiqada bitta GPS nuqta yuboradi.
func gpsEcoCommand(minutes int) (string, bool) {
	if minutes < gpsEcoMinMinutes || minutes > gpsEcoMaxMinutes {
		return "", false
	}
	return "SWMODE,1," + strconv.Itoa(minutes) + "#", true
}

// GpsEco ulangan qurilmani eco (interval) rejimga o'tkazadi: har N daqiqada ma'lumot yuboradi.
func (s *ServerModel) GpsEco(c *gin.Context) {
	if s.GT06 == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "gps tcp server is disabled"})
		return
	}
	var req gpsEcoRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid body"})
		return
	}
	req.IMEI = strings.TrimSpace(req.IMEI)
	command, ok := gpsEcoCommand(req.Minutes)
	if req.IMEI == "" || !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "imei and minutes (1-720) required"})
		return
	}
	s.sendGpsCommand(c, req.IMEI, command)
}

func validGpsCommand(cmd string) bool {
	if len(cmd) == 0 || len(cmd) > 100 || !strings.HasSuffix(cmd, "#") {
		return false
	}
	for _, r := range cmd {
		if r < 0x20 || r > 0x7e {
			return false
		}
	}
	return true
}
