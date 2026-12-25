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

var transferFileTypes = []string{"transport_docs", "driver_docs"}

func isAllowedTransferFileType(value string) bool {
	for _, item := range transferFileTypes {
		if item == value {
			return true
		}
	}
	return false
}

func listTransferFilesByType(id int64) map[string][]string {
	result := make(map[string][]string, len(transferFileTypes))
	for _, fileType := range transferFileTypes {
		result[fileType] = make([]string, 0)
		dir := filepath.Join("uploads", "warehouse-transfers", strconv.FormatInt(id, 10), fileType)
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}
		for _, entry := range entries {
			if entry.IsDir() {
				continue
			}
			relativePath := filepath.ToSlash(filepath.Join(
				"warehouse-transfers",
				strconv.FormatInt(id, 10),
				fileType,
				entry.Name(),
			))
			result[fileType] = append(result[fileType], relativePath)
		}
	}
	return result
}

func (s *ServerModel) CreateWarehouseTransfer(c *gin.Context) {
	var request models.CreateWarehouseTransferRequest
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
		len(request.Lines) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	userID, _ := c.Get("user_id")
	createdBy, _ := userID.(int64)

	if !s.canViewWarehouseCosts(c) {
		request.AmountUSD = 0
		request.ExtraCostsUSD = 0
		request.AgentAmountUSD = 0
		request.AgentAmountCNY = 0
		request.AmountCNY = 0
		request.ExtraCostsCNY = 0
		request.DeclarantAmountUSD = 0
		request.DeclarantAmountCNY = 0
		for i := range request.Lines {
			request.Lines[i].AmountCNY = 0
			request.Lines[i].AmountUSD = 0
		}
	}

	transfer, err := s.Store.Repo().CreateWarehouseTransfer(c.Request.Context(), request, createdBy)
	if err != nil {
		switch err {
		case store.ErrInvalidTransfer:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid transfer"})
		case store.ErrInvalidTransferWarehouse:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid warehouse types"})
		case store.ErrInvalidChiqimQuantities:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid transfer quantity"})
		case store.ErrCargoHasOpenException:
			c.JSON(http.StatusConflict, gin.H{"error": "cargo has open exception"})
		case store.ErrBalanceNotAvailable:
			c.JSON(http.StatusConflict, gin.H{"error": "balance not available"})
		case store.ErrGpsDeviceNotFound:
			c.JSON(http.StatusBadRequest, gin.H{"error": "gps device not found"})
		case store.ErrInvalidArrivalDate:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid expected arrival date"})
		case store.ErrAmountMismatch:
			c.JSON(http.StatusBadRequest, gin.H{"error": "amount mismatch"})
		case store.ErrWeightCapacityExceeded:
			c.JSON(http.StatusBadRequest, gin.H{"error": "weight capacity exceeded"})
		case store.ErrVolumeCapacityExceeded:
			c.JSON(http.StatusBadRequest, gin.H{"error": "volume capacity exceeded"})
		case store.ErrInvalidFxRate:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid usd_cny_rate"})
		case sql.ErrNoRows:
			c.JSON(http.StatusNotFound, gin.H{"error": "warehouse or balance not found"})
		default:
			s.abortDB(c, err)
		}
		return
	}

	c.JSON(http.StatusOK, gin.H{"transfer": transfer})
}

func (s *ServerModel) WarehouseTransferDetail(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	transfer, err := s.Store.Repo().GetWarehouseTransferByID(c.Request.Context(), id)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "transfer not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	extraCostEntries, err := s.Store.Repo().ListWarehouseTransferExtraCostEntries(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	unitCosts, err := s.Store.Repo().ListCargoUnitCosts(c.Request.Context(), 0, 0, 0, id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	canView := s.canViewWarehouseCosts(c)
	if !canView {
		maskTransferMoney(&transfer)
		extraCostEntries = nil
		unitCosts = nil
	}

	c.JSON(http.StatusOK, gin.H{
		"transfer":           transfer,
		"extra_cost_entries": extraCostEntries,
		"unit_costs":         unitCosts,
		"files":              listTransferFilesByType(id),
		"can_view_money":     canView,
	})
}

// AddWarehouseTransferExtraCost: deklarant qo'shimcha to'lovi (deklarant agent balansiga).
func (s *ServerModel) AddWarehouseTransferExtraCost(c *gin.Context) {
	s.addWarehouseTransferCost(c, false)
}

// AddWarehouseTransferFuraCost: fura uchun qo'shimcha to'lov (mijoz balansidan yechiladi).
func (s *ServerModel) AddWarehouseTransferFuraCost(c *gin.Context) {
	s.addWarehouseTransferCost(c, true)
}

func (s *ServerModel) addWarehouseTransferCost(c *gin.Context, fura bool) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	var request models.AddWarehouseTransferExtraCostRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	request.Comment = strings.TrimSpace(request.Comment)
	if (request.AmountUSD <= 0 && request.AmountCNY <= 0) || request.Comment == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	if !s.canViewWarehouseCosts(c) {
		c.JSON(http.StatusForbidden, gin.H{"error": "no permission to view or edit warehouse costs"})
		return
	}

	userID, _ := c.Get("user_id")
	createdBy, _ := userID.(int64)

	var transfer models.WarehouseTransfer
	if fura {
		transfer, err = s.Store.Repo().AddWarehouseTransferFuraCost(
			c.Request.Context(), id, request.AmountUSD, request.AmountCNY, request.Comment, createdBy,
		)
	} else {
		transfer, err = s.Store.Repo().AddWarehouseTransferExtraCost(
			c.Request.Context(),
			id,
			request.AmountUSD,
			request.AmountCNY,
			request.Comment,
			createdBy,
		)
	}
	if err != nil {
		switch err {
		case sql.ErrNoRows:
			c.JSON(http.StatusNotFound, gin.H{"error": "transfer not found"})
		case store.ErrInvalidFxRate:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid usd_cny_rate"})
		case store.ErrInvalidTransfer:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid transfer costs"})
		case store.ErrExtraCostLocked:
			c.JSON(http.StatusConflict, gin.H{"error": "extra costs locked"})
		default:
			s.abortDB(c, err)
		}
		return
	}

	extraCostEntries, err := s.Store.Repo().ListWarehouseTransferExtraCostEntries(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	unitCosts, err := s.Store.Repo().ListCargoUnitCosts(c.Request.Context(), 0, 0, 0, id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"transfer":           transfer,
		"extra_cost_entries": extraCostEntries,
		"unit_costs":         unitCosts,
	})
}

func (s *ServerModel) UploadWarehouseTransferFiles(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().TransferExists(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "transfer not found"})
		return
	}

	fileType := strings.TrimSpace(strings.ToLower(c.PostForm("file_type")))
	if !isAllowedTransferFileType(fileType) {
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

	dir := filepath.Join("uploads", "warehouse-transfers", strconv.FormatInt(id, 10), fileType)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		s.abortDB(c, err)
		return
	}

	saved := make([]string, 0, len(files))
	timestamp := time.Now().Unix()
	for index, header := range files {
		safeName := filepath.Base(header.Filename)
		filename := fmt.Sprintf("%d_%d_%s", timestamp, index, safeName)
		destination := filepath.Join(dir, filename)
		if err := c.SaveUploadedFile(header, destination); err != nil {
			s.abortDB(c, err)
			return
		}
		relativePath := filepath.ToSlash(filepath.Join(
			"warehouse-transfers",
			strconv.FormatInt(id, 10),
			fileType,
			filename,
		))
		saved = append(saved, relativePath)
	}

	c.JSON(http.StatusOK, gin.H{
		"files": listTransferFilesByType(id),
		"saved": saved,
	})
}

func (s *ServerModel) WarehouseInTransitTransfersList(c *gin.Context) {
	items, err := s.Store.Repo().ListInTransitWarehouseTransfers(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"transfers": items})
}

func (s *ServerModel) WarehousePendingTransfersList(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().WarehouseExists(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "warehouse not found"})
		return
	}

	warehouse, err := s.Store.Repo().GetWarehouseByID(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	items, err := s.Store.Repo().ListPendingWarehouseTransfers(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"warehouse": warehouse,
		"transfers": items,
	})
}

func (s *ServerModel) AcceptWarehouseTransferKirim(c *gin.Context) {
	warehouseID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || warehouseID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	transferID, err := strconv.ParseInt(c.Param("transferId"), 10, 64)
	if err != nil || transferID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	var request models.AcceptWarehouseTransferKirimRequest
	if err := c.ShouldBindJSON(&request); err != nil || request.TransferLineID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	userID, _ := c.Get("user_id")
	acceptedBy, _ := userID.(int64)

	if err := s.Store.Repo().AcceptWarehouseTransferKirim(
		c.Request.Context(),
		warehouseID,
		request,
		acceptedBy,
	); err != nil {
		switch err {
		case sql.ErrNoRows:
			c.JSON(http.StatusNotFound, gin.H{"error": "transfer line not found"})
		case store.ErrInvalidKirimQuantities:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid kirim quantities"})
		case store.ErrInvalidExceptionCode:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid exception code"})
		case store.ErrInvalidExceptionAmount:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid exception amount"})
		case store.ErrInvalidFxRate:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid usd_cny_rate"})
		case store.ErrTransferLineComplete:
			c.JSON(http.StatusConflict, gin.H{"error": "transfer line already complete"})
		case store.ErrInvalidTransferWarehouse:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid warehouse"})
		default:
			s.abortDB(c, err)
		}
		return
	}

	transfer, err := s.Store.Repo().GetWarehouseTransferByID(c.Request.Context(), transferID)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":  "transfer cargo accepted",
		"transfer": transfer,
	})
}
