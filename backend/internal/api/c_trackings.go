package api

import (
	"database/sql"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
	"logistics-backend/internal/store"
)

var trackingFileTypes = []string{"car_photos", "extra_docs", "tender_docs", "photo", "ci_pl", "export_declaration", "cmp", "customs_additional"}

func isAllowedTrackingFileType(value string) bool {
	for _, item := range trackingFileTypes {
		if item == value {
			return true
		}
	}
	return false
}

func listTrackingFilesByType(id int64) map[string][]string {
	result := make(map[string][]string, len(trackingFileTypes))
	for _, fileType := range trackingFileTypes {
		result[fileType] = make([]string, 0)
		dir := filepath.Join("uploads", "trackings", strconv.FormatInt(id, 10), fileType)
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}
		for _, entry := range entries {
			if entry.IsDir() {
				continue
			}
			relativePath := filepath.ToSlash(filepath.Join(
				"trackings",
				strconv.FormatInt(id, 10),
				fileType,
				entry.Name(),
			))
			result[fileType] = append(result[fileType], relativePath)
		}
	}
	return result
}

func (s *ServerModel) TrackingsList(c *gin.Context) {
	items, err := s.Store.Repo().ListTrackings(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"trackings": items})
}

func (s *ServerModel) TrackingDetail(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	tracking, err := s.Store.Repo().GetTrackingByID(c.Request.Context(), id)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "tracking not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	cargoItems, err := s.Store.Repo().GetTrackingCargoItems(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	unitCosts, err := s.Store.Repo().ListCargoUnitCosts(c.Request.Context(), 0, 0, id, 0)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	extraCostEntries, err := s.Store.Repo().ListTrackingExtraCostEntries(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	canView := s.canViewTrackingAmounts(c)
	if !canView {
		maskTrackingMoney(&tracking)
		maskTrackingCargoMoney(cargoItems)
		unitCosts = nil
		extraCostEntries = nil
	}

	editLocked, err := s.Store.Repo().TrackingEditLocked(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"tracking":           tracking,
		"cargo_items":        cargoItems,
		"unit_costs":         unitCosts,
		"extra_cost_entries": extraCostEntries,
		"files":              listTrackingFilesByType(id),
		"can_view_money":     canView,
		"can_edit":           s.userHasRoute(c, "/api/trackings"),
		"edit_locked":        editLocked,
	})
}

// UpdateTracking: tracking'ni to'liq tahrirlash. Ruxsat — tracking yaratish ruxsati
// ("/api/trackings") bilan bir xil. Yuklar omborga qabul qilingandan keyin taqiqlanadi.
func (s *ServerModel) UpdateTracking(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	if !s.userHasRoute(c, "/api/trackings") {
		c.JSON(http.StatusForbidden, gin.H{"error": "/api/trackings: no permission", "route": "/api/trackings"})
		return
	}

	var request models.CreateTrackingRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	truck, ok := s.requireTruck(c, request.TruckID)
	if !ok {
		return
	}
	request.CarNumber = truck.PlateNumber
	request.DriverName = truck.DriverName
	request.DriverPhone = truck.DriverPhone
	request.LoadingDate = strings.TrimSpace(request.LoadingDate)
	request.ExpectedArrivalDate = strings.TrimSpace(request.ExpectedArrivalDate)
	if request.CarNumber == "" || request.LoadingDate == "" || request.ExpectedArrivalDate == "" ||
		len(request.CargoItems) == 0 || request.WarehouseID <= 0 || request.AgentID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	userID, _ := c.Get("user_id")
	updatedBy, _ := userID.(int64)

	tracking, err := s.Store.Repo().UpdateTracking(
		c.Request.Context(), id, request, !s.canViewTrackingAmounts(c), updatedBy,
	)
	if err != nil {
		switch err {
		case sql.ErrNoRows:
			c.JSON(http.StatusNotFound, gin.H{"error": "tracking, warehouse or agent not found"})
		case store.ErrTrackingEditLocked:
			c.JSON(http.StatusConflict, gin.H{"error": "Tracking yuklari omborga qabul qilingan — o'zgartirib bo'lmaydi"})
		case store.ErrTrackingMoneyLocked:
			c.JSON(http.StatusConflict, gin.H{"error": "Tracking bo'yicha to'lov qilingan — summa, agent va yuklarni o'zgartirib bo'lmaydi"})
		case store.ErrCargoItemNotFound:
			c.JSON(http.StatusBadRequest, gin.H{"error": "cargo item not found"})
		case store.ErrInvalidCargoSelection:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cargo selection"})
		case store.ErrNoShippedCargo:
			c.JSON(http.StatusBadRequest, gin.H{"error": "no shipped cargo"})
		case store.ErrGpsDeviceNotFound:
			c.JSON(http.StatusBadRequest, gin.H{"error": "gps device not found"})
		case store.ErrInvalidArrivalDate:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid expected arrival date"})
		case store.ErrWeightCapacityExceeded:
			c.JSON(http.StatusBadRequest, gin.H{"error": "weight capacity exceeded"})
		case store.ErrInvalidMoneyInput:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid amount"})
		default:
			if strings.Contains(err.Error(), "invalid loading date") {
				c.JSON(http.StatusBadRequest, gin.H{"error": "invalid loading date"})
				return
			}
			s.abortDB(c, err)
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{"tracking": tracking})
}

func (s *ServerModel) CreateTracking(c *gin.Context) {
	var request models.CreateTrackingRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	truck, ok := s.requireTruck(c, request.TruckID)
	if !ok {
		return
	}
	request.CarNumber = truck.PlateNumber
	request.DriverName = truck.DriverName
	request.DriverPhone = truck.DriverPhone
	request.LoadingDate = strings.TrimSpace(request.LoadingDate)
	request.ExpectedArrivalDate = strings.TrimSpace(request.ExpectedArrivalDate)
	if request.CarNumber == "" || request.LoadingDate == "" || request.ExpectedArrivalDate == "" ||
		len(request.CargoItems) == 0 || request.WarehouseID <= 0 || request.AgentID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	userID, _ := c.Get("user_id")
	createdBy, _ := userID.(int64)

	if !s.canViewTrackingAmounts(c) {
		request.AmountUSD = 0
		request.ExtraCostsUSD = 0
		for i := range request.CargoItems {
			request.CargoItems[i].AmountUSD = 0
		}
	}

	tracking, err := s.Store.Repo().CreateTracking(c.Request.Context(), request, createdBy)
	if err != nil {
		switch err {
		case sql.ErrNoRows:
			c.JSON(http.StatusNotFound, gin.H{"error": "zayavka, warehouse or agent not found"})
		case store.ErrCargoItemNotFound:
			c.JSON(http.StatusBadRequest, gin.H{"error": "cargo item not found"})
		case store.ErrCargoItemAlreadyLoaded:
			c.JSON(http.StatusConflict, gin.H{"error": "cargo item already loaded"})
		case store.ErrInvalidCargoSelection:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cargo selection"})
		case store.ErrNoShippedCargo:
			c.JSON(http.StatusBadRequest, gin.H{"error": "no shipped cargo"})
		case store.ErrGpsDeviceNotFound:
			c.JSON(http.StatusBadRequest, gin.H{"error": "gps device not found"})
		case store.ErrInvalidArrivalDate:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid expected arrival date"})
		case store.ErrWeightCapacityExceeded:
			c.JSON(http.StatusBadRequest, gin.H{"error": "weight capacity exceeded"})
		case store.ErrAmountMismatch:
			c.JSON(http.StatusBadRequest, gin.H{"error": "amount mismatch"})
		case store.ErrInvalidFxRate:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid usd_cny_rate"})
		default:
			if strings.Contains(err.Error(), "invalid loading date") {
				c.JSON(http.StatusBadRequest, gin.H{"error": "invalid loading date"})
				return
			}
			s.abortDB(c, err)
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{"tracking": tracking})
}

func (s *ServerModel) UploadTrackingFiles(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().TrackingExists(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "tracking not found"})
		return
	}

	fileType := strings.TrimSpace(strings.ToLower(c.PostForm("file_type")))
	if !isAllowedTrackingFileType(fileType) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid file type"})
		return
	}

	form, err := c.MultipartForm()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	files := form.File["files"]
	if len(files) == 0 {
		files = form.File["images"]
	}
	if len(files) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "no files uploaded"})
		return
	}

	dir := filepath.Join("uploads", "trackings", strconv.FormatInt(id, 10), fileType)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		s.abortDB(c, err)
		return
	}

	saved := make([]string, 0, len(files))
	timestamp := time.Now().Unix()
	for index, header := range files {
		if fileType == "photo" {
			contentType := header.Header.Get("Content-Type")
			ext := strings.ToLower(filepath.Ext(header.Filename))
			isImage := strings.HasPrefix(contentType, "image/")
			if !isImage && ext != ".jpg" && ext != ".jpeg" && ext != ".png" && ext != ".webp" && ext != ".gif" && ext != ".bmp" {
				c.JSON(http.StatusBadRequest, gin.H{"error": "only image allowed"})
				return
			}
		}

		safeName := filepath.Base(header.Filename)
		filename := fmt.Sprintf("%d_%d_%s", timestamp, index, safeName)
		destination := filepath.Join(dir, filename)
		if err := c.SaveUploadedFile(header, destination); err != nil {
			s.abortDB(c, err)
			return
		}
		relativePath := filepath.ToSlash(filepath.Join(
			"trackings",
			strconv.FormatInt(id, 10),
			fileType,
			filename,
		))
		saved = append(saved, relativePath)
	}

	c.JSON(http.StatusOK, gin.H{
		"files": listTrackingFilesByType(id),
		"saved": saved,
	})
}

func (s *ServerModel) DeleteTrackingFile(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().TrackingExists(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "tracking not found"})
		return
	}

	var request struct {
		Path string `json:"path"`
	}
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	cleanPath := filepath.ToSlash(strings.TrimSpace(request.Path))
	cleanPath = strings.TrimPrefix(cleanPath, "/")
	prefix := fmt.Sprintf("trackings/%d/", id)
	if cleanPath == "" || strings.Contains(cleanPath, "..") || !strings.HasPrefix(cleanPath, prefix) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid file path"})
		return
	}

	parts := strings.Split(cleanPath, "/")
	if len(parts) != 4 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid file path"})
		return
	}
	fileType := parts[2]
	if !isAllowedTrackingFileType(fileType) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid file type"})
		return
	}

	fullPath := filepath.Join("uploads", filepath.FromSlash(cleanPath))
	info, err := os.Stat(fullPath)
	if err != nil || info.IsDir() {
		c.JSON(http.StatusNotFound, gin.H{"error": "file not found"})
		return
	}
	if err := os.Remove(fullPath); err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "file deleted",
		"path":    cleanPath,
		"files":   listTrackingFilesByType(id),
	})
}

func (s *ServerModel) AddTrackingExtraCost(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	var request models.AddTrackingExtraCostRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	request.Comment = strings.TrimSpace(request.Comment)
	if (request.AmountUSD <= 0.004 && request.AmountCNY <= 0.004) || request.Comment == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	if !s.canViewTrackingAmounts(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "no permission to view or edit tracking amounts"})
		return
	}

	userID, _ := c.Get("user_id")
	createdBy, _ := userID.(int64)

	tracking, err := s.Store.Repo().AddTrackingExtraCost(
		c.Request.Context(),
		id,
		request.AmountUSD,
		request.AmountCNY,
		request.Comment,
		createdBy,
	)
	if err != nil {
		switch err {
		case sql.ErrNoRows:
			c.JSON(http.StatusNotFound, gin.H{"error": "tracking not found"})
		case store.ErrInvalidFxRate:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid usd_cny_rate"})
		case store.ErrInvalidTransfer:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid tracking costs"})
		case store.ErrExtraCostLocked:
			c.JSON(http.StatusConflict, gin.H{"error": "extra costs locked"})
		default:
			s.abortDB(c, err)
		}
		return
	}

	cargoItems, err := s.Store.Repo().GetTrackingCargoItems(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	unitCosts, err := s.Store.Repo().ListCargoUnitCosts(c.Request.Context(), 0, 0, id, 0)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	extraCostEntries, err := s.Store.Repo().ListTrackingExtraCostEntries(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"tracking":           tracking,
		"cargo_items":        cargoItems,
		"unit_costs":         unitCosts,
		"extra_cost_entries": extraCostEntries,
	})
}
