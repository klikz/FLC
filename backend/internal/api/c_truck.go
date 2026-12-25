package api

import (
	"database/sql"
	"errors"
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

var truckFileTypes = []string{"license", "tech_passport"}

func isAllowedTruckFileType(value string) bool {
	for _, item := range truckFileTypes {
		if item == value {
			return true
		}
	}
	return false
}

func listTruckFilesByType(id int64) map[string][]string {
	result := make(map[string][]string, len(truckFileTypes))
	for _, fileType := range truckFileTypes {
		result[fileType] = make([]string, 0)
		dir := filepath.Join("uploads", "trucks", strconv.FormatInt(id, 10), fileType)
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}
		for _, entry := range entries {
			if entry.IsDir() {
				continue
			}
			result[fileType] = append(result[fileType], filepath.ToSlash(filepath.Join(
				"trucks",
				strconv.FormatInt(id, 10),
				fileType,
				entry.Name(),
			)))
		}
	}
	return result
}

func (s *ServerModel) respondTruckError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, store.ErrTruckExists):
		c.JSON(http.StatusConflict, gin.H{"error": "truck already exists"})
	case errors.Is(err, store.ErrTruckPlateDeleted):
		c.JSON(http.StatusConflict, gin.H{"error": "truck plate belongs to deleted truck"})
	case errors.Is(err, store.ErrTruckNotFound):
		c.JSON(http.StatusNotFound, gin.H{"error": "truck not found"})
	case errors.Is(err, store.ErrTruckRequired):
		c.JSON(http.StatusBadRequest, gin.H{"error": "truck required"})
	case errors.Is(err, store.ErrInvalidTruck):
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
	default:
		s.abortDB(c, err)
	}
}

// requireTruck tashish yaratishda tanlangan furani tekshiradi; xato bo'lsa javob yozadi.
func (s *ServerModel) requireTruck(c *gin.Context, truckID int64) (models.Truck, bool) {
	truck, err := s.Store.Repo().ResolveTruck(c.Request.Context(), truckID)
	if err != nil {
		s.respondTruckError(c, err)
		return truck, false
	}
	return truck, true
}

func parseTruckID(c *gin.Context) (int64, bool) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return 0, false
	}
	return id, true
}

func (s *ServerModel) TrucksList(c *gin.Context) {
	items, err := s.Store.Repo().ListTrucks(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"trucks": items})
}

func (s *ServerModel) TruckDetail(c *gin.Context) {
	id, ok := parseTruckID(c)
	if !ok {
		return
	}
	item, err := s.Store.Repo().GetTruck(c.Request.Context(), id)
	if err != nil {
		s.respondTruckError(c, err)
		return
	}
	item.Files = listTruckFilesByType(id)
	c.JSON(http.StatusOK, gin.H{"truck": item})
}

func (s *ServerModel) CreateTruck(c *gin.Context) {
	var request models.SaveTruckRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	createdBy := c.GetInt64("user_id")
	item, err := s.Store.Repo().CreateTruck(c.Request.Context(), request, createdBy)
	if err != nil {
		s.respondTruckError(c, err)
		return
	}
	item.Files = listTruckFilesByType(item.ID)
	c.JSON(http.StatusOK, gin.H{"truck": item})
}

func (s *ServerModel) UpdateTruck(c *gin.Context) {
	id, ok := parseTruckID(c)
	if !ok {
		return
	}
	var request models.SaveTruckRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	item, err := s.Store.Repo().UpdateTruck(c.Request.Context(), id, request)
	if err != nil {
		s.respondTruckError(c, err)
		return
	}
	item.Files = listTruckFilesByType(id)
	c.JSON(http.StatusOK, gin.H{"truck": item})
}

func (s *ServerModel) DeleteTruck(c *gin.Context) {
	id, ok := parseTruckID(c)
	if !ok {
		return
	}
	if err := s.Store.Repo().DeleteTruck(c.Request.Context(), id); err != nil {
		s.respondTruckError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "truck deleted"})
}

func (s *ServerModel) UploadTruckFiles(c *gin.Context) {
	id, ok := parseTruckID(c)
	if !ok {
		return
	}
	exists, err := s.Store.Repo().TruckExists(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "truck not found"})
		return
	}

	fileType := strings.TrimSpace(strings.ToLower(c.PostForm("file_type")))
	if !isAllowedTruckFileType(fileType) {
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
		c.JSON(http.StatusBadRequest, gin.H{"error": "no files uploaded"})
		return
	}

	dir := filepath.Join("uploads", "trucks", strconv.FormatInt(id, 10), fileType)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		s.abortDB(c, err)
		return
	}

	timestamp := time.Now().Unix()
	for index, header := range files {
		contentType := header.Header.Get("Content-Type")
		ext := strings.ToLower(filepath.Ext(header.Filename))
		isImage := strings.HasPrefix(contentType, "image/") ||
			ext == ".jpg" || ext == ".jpeg" || ext == ".png" || ext == ".webp" || ext == ".gif" || ext == ".bmp"
		if !isImage && ext != ".pdf" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "only image or pdf allowed"})
			return
		}
		filename := fmt.Sprintf("%d_%d_%s", timestamp, index, filepath.Base(header.Filename))
		if err := c.SaveUploadedFile(header, filepath.Join(dir, filename)); err != nil {
			s.abortDB(c, err)
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"files": listTruckFilesByType(id)})
}

func (s *ServerModel) DeleteTruckFile(c *gin.Context) {
	id, ok := parseTruckID(c)
	if !ok {
		return
	}
	var request struct {
		Path string `json:"path"`
	}
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	cleanPath := strings.TrimPrefix(filepath.ToSlash(strings.TrimSpace(request.Path)), "/")
	prefix := fmt.Sprintf("trucks/%d/", id)
	parts := strings.Split(cleanPath, "/")
	if cleanPath == "" || strings.Contains(cleanPath, "..") || !strings.HasPrefix(cleanPath, prefix) ||
		len(parts) != 4 || !isAllowedTruckFileType(parts[2]) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid file path"})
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
	c.JSON(http.StatusOK, gin.H{"files": listTruckFilesByType(id)})
}

func (s *ServerModel) TruckTripsReport(c *gin.Context) {
	filter := models.TruckTripFilter{
		DateFrom:   strings.TrimSpace(c.Query("date_from")),
		DateTo:     strings.TrimSpace(c.Query("date_to")),
		DriverName: strings.TrimSpace(c.Query("driver_name")),
		Rated:      strings.TrimSpace(c.Query("rated")),
	}
	for _, value := range []string{filter.DateFrom, filter.DateTo} {
		if value == "" {
			continue
		}
		if _, err := time.Parse("2006-01-02", value); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid date"})
			return
		}
	}
	if raw := strings.TrimSpace(c.Query("truck_id")); raw != "" {
		truckID, err := strconv.ParseInt(raw, 10, 64)
		if err != nil || truckID < 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid truck_id"})
			return
		}
		filter.TruckID = truckID
	}

	items, summary, err := s.Store.Repo().ListTruckTrips(c.Request.Context(), filter)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	// Kelishuv summasi: tracking va transfer uchun mavjud ko'rish huquqlari bo'yicha.
	canViewTracking := s.canViewTrackingAmounts(c)
	canViewTransfer := s.canViewWarehouseCosts(c)
	for i := range items {
		visible := (items[i].Kind == models.TruckTripKindTracking && canViewTracking) ||
			(items[i].Kind == models.TruckTripKindTransfer && canViewTransfer)
		if !visible {
			items[i].AmountUSD = 0
			items[i].AmountCNY = 0
			items[i].Currency = ""
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"trips":   items,
		"summary": summary,
		"can_view_money": gin.H{
			"tracking": canViewTracking,
			"transfer": canViewTransfer,
		},
	})
}

func parseTripRef(c *gin.Context) (string, int64, bool) {
	kind := strings.TrimSpace(c.Param("kind"))
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 || (kind != models.TruckTripKindTracking && kind != models.TruckTripKindTransfer) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return "", 0, false
	}
	return kind, id, true
}

func (s *ServerModel) respondTripError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, sql.ErrNoRows):
		c.JSON(http.StatusNotFound, gin.H{"error": "trip not found"})
	case errors.Is(err, store.ErrTripNotArrived):
		c.JSON(http.StatusBadRequest, gin.H{"error": "trip not arrived"})
	case errors.Is(err, store.ErrInvalidTripRating), errors.Is(err, store.ErrInvalidTripKind):
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid rating"})
	case errors.Is(err, store.ErrInvalidTripArrival):
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid arrival date"})
	default:
		s.abortDB(c, err)
	}
}

func (s *ServerModel) RateTruckTrip(c *gin.Context) {
	kind, id, ok := parseTripRef(c)
	if !ok {
		return
	}
	var request models.RateTripRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	if err := s.Store.Repo().RateTrip(c.Request.Context(), kind, id, request, c.GetInt64("user_id")); err != nil {
		s.respondTripError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "trip rated"})
}

func (s *ServerModel) UpdateTruckTripArrival(c *gin.Context) {
	kind, id, ok := parseTripRef(c)
	if !ok {
		return
	}
	var request models.UpdateTripArrivalRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	if err := s.Store.Repo().UpdateTripArrival(c.Request.Context(), kind, id, request.ArrivedAt); err != nil {
		s.respondTripError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "arrival updated"})
}
