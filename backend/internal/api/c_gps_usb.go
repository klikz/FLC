package api

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/logger"
	"logistics-backend/internal/neoway"
)

const (
	gpsSettingUsbServer = "usb_server"
	gpsUsbTimeout       = 25 * time.Second
	gpsUsbBackupDir     = "gps-backup"
)

// gpsUsbDefaultServer oxirgi yozilgan adres, bo'lmasa config dagi public_server.
func (s *ServerModel) gpsUsbDefaultServer(ctx context.Context) (string, error) {
	v, err := s.Store.Repo().GetGpsSetting(ctx, gpsSettingUsbServer)
	if err != nil {
		return "", err
	}
	if v == "" && s.Config != nil {
		v = strings.TrimSpace(s.Config.GPS.PublicServer)
	}
	return v, nil
}

// GpsUsb USB sozlash dialogi uchun oxirgi server adresi va topilgan Neoway portlarini qaytaradi.
func (s *ServerModel) GpsUsb(c *gin.Context) {
	server, err := s.gpsUsbDefaultServer(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	ports, err := neoway.ListPorts()
	resp := gin.H{"server": server, "ports": ports}
	if err != nil {
		resp["ports"] = []neoway.Port{}
		resp["ports_error"] = err.Error()
	}
	c.JSON(http.StatusOK, resp)
}

type gpsUsbConfigureRequest struct {
	Server string `json:"server"`
}

// GpsUsbConfigure backend kompyuteriga USB orqali ulangan trackerga server adresini yozadi.
func (s *ServerModel) GpsUsbConfigure(c *gin.Context) {
	var req gpsUsbConfigureRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid body"})
		return
	}
	srv, err := neoway.ParseServer(req.Server)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	log := logger.FromContext(c)
	res, err := neoway.Configure(srv, gpsUsbBackupDir, gpsUsbTimeout)
	switch {
	case errors.Is(err, neoway.ErrBusy):
		c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
		return
	case errors.Is(err, neoway.ErrNoDevice):
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	case err != nil:
		log.Warn().Err(err).Str("port", res.Port).Str("imei", res.IMEI).Msg("gps usb configure failed")
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	// So'rov konteksti uzoq USB jarayonidan keyin tugagan bo'lishi mumkin.
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := s.Store.Repo().SetGpsSetting(ctx, gpsSettingUsbServer, srv.String()); err != nil {
		log.Warn().Err(err).Msg("gps usb server setting not saved")
	}
	log.Info().Str("port", res.Port).Str("imei", res.IMEI).Str("previous", res.Previous).
		Str("server", res.Server).Str("backup", res.BackupFile).Msg("gps usb configured")
	c.JSON(http.StatusOK, gin.H{"result": res})
}
