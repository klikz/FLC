package api

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
	"logistics-backend/internal/store"
)

func (s *ServerModel) WarehousesList(c *gin.Context) {
	warehouseType := strings.TrimSpace(c.Query("type"))
	items, err := s.Store.Repo().ListWarehouses(c.Request.Context(), warehouseType)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"warehouses": items})
}

func (s *ServerModel) CreateWarehouse(c *gin.Context) {
	var request models.CreateWarehouseRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	warehouseType := strings.TrimSpace(request.WarehouseType)
	if warehouseType == "" {
		warehouseType = models.WarehouseTypeTashqi
	}
	if warehouseType != models.WarehouseTypeTashqi && warehouseType != models.WarehouseTypeIchki {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid warehouse type"})
		return
	}

	item, err := s.Store.Repo().CreateWarehouse(c.Request.Context(), request.Name, warehouseType)
	if err != nil {
		if strings.Contains(err.Error(), "unique") || strings.Contains(err.Error(), "duplicate") {
			c.JSON(http.StatusConflict, gin.H{"error": "warehouse already exists"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"warehouse": item})
}

func (s *ServerModel) DeleteWarehouse(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	if err := s.Store.Repo().DeleteWarehouse(c.Request.Context(), id); err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "warehouse not found"})
			return
		}
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "warehouse deleted"})
}

func (s *ServerModel) WarehouseCargoList(c *gin.Context) {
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

	items, err := s.Store.Repo().ListWarehouseCargoItems(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	warehouse, err := s.Store.Repo().GetWarehouseByID(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"warehouse":   warehouse,
		"cargo_items": items,
	})
}

func (s *ServerModel) WarehouseZayavkaKirimDetail(c *gin.Context) {
	warehouseID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || warehouseID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	zayavkaID, err := strconv.ParseInt(c.Param("zayavkaId"), 10, 64)
	if err != nil || zayavkaID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	warehouse, err := s.Store.Repo().GetWarehouseByID(c.Request.Context(), warehouseID)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "warehouse not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	zayavka, err := s.Store.Repo().GetZayavkaByID(c.Request.Context(), zayavkaID)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	cargoItems, err := s.Store.Repo().ListWarehouseZayavkaCargoItems(
		c.Request.Context(),
		warehouseID,
		zayavkaID,
	)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if len(cargoItems) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "warehouse cargo not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"warehouse":   warehouse,
		"zayavka":     zayavka,
		"cargo_items": cargoItems,
	})
}

func (s *ServerModel) AcceptWarehouseKirim(c *gin.Context) {
	warehouseID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || warehouseID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	var request models.AcceptWarehouseKirimRequest
	if err := c.ShouldBindJSON(&request); err != nil || request.CargoItemID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	userID, _ := c.Get("user_id")
	acceptedBy, _ := userID.(int64)

	if err := s.Store.Repo().AcceptWarehouseKirim(
		c.Request.Context(),
		warehouseID,
		request,
		acceptedBy,
	); err != nil {
		switch err {
		case sql.ErrNoRows:
			c.JSON(http.StatusConflict, gin.H{"error": "cargo already accepted or not found at warehouse"})
		case store.ErrInvalidKirimQuantities:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid kirim quantities"})
		case store.ErrKirimCommentRequired:
			c.JSON(http.StatusBadRequest, gin.H{"error": "kirim comment required"})
		case store.ErrInvalidExceptionCode:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid exception code"})
		case store.ErrInvalidExceptionAmount:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid exception amount"})
		case store.ErrInvalidFxRate:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid usd_cny_rate"})
		case store.ErrKirimAlreadyComplete:
			c.JSON(http.StatusConflict, gin.H{"error": "kirim already complete"})
		default:
			s.abortDB(c, err)
		}
		return
	}

	warehouse, err := s.Store.Repo().GetWarehouseByID(c.Request.Context(), warehouseID)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":   "cargo accepted",
		"warehouse": warehouse,
	})
}

func (s *ServerModel) WarehouseBalanceList(c *gin.Context) {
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

	items, err := s.Store.Repo().ListWarehouseBalanceItems(c.Request.Context(), id)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	canView := s.canViewWarehouseCosts(c)
	if !canView {
		maskBalanceItemsMoney(items)
	}

	c.JSON(http.StatusOK, gin.H{
		"warehouse":      warehouse,
		"balance":        items,
		"can_view_money": canView,
	})
}

func (s *ServerModel) WarehouseBalanceItemDetail(c *gin.Context) {
	warehouseID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || warehouseID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	balanceItemID, err := strconv.ParseInt(c.Param("balanceItemId"), 10, 64)
	if err != nil || balanceItemID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	exists, err := s.Store.Repo().WarehouseExists(c.Request.Context(), warehouseID)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "warehouse not found"})
		return
	}

	detail, err := s.Store.Repo().GetWarehouseBalanceItemDetail(
		c.Request.Context(),
		warehouseID,
		balanceItemID,
	)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "balance item not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	canView := s.canViewWarehouseCosts(c)
	if !canView {
		maskBalanceItemMoney(&detail.BalanceItem)
		maskCostSummary(&detail.CostSummary)
		detail.UnitCosts = nil
	}

	c.JSON(http.StatusOK, gin.H{
		"warehouse":      detail.Warehouse,
		"balance_item":   detail.BalanceItem,
		"tracking":       detail.Tracking,
		"kirim_history":  detail.KirimHistory,
		"exceptions":     detail.Exceptions,
		"transfers":      detail.Transfers,
		"chiqim_history": detail.ChiqimHistory,
		"cost_summary":   detail.CostSummary,
		"unit_costs":     detail.UnitCosts,
		"can_view_money": canView,
	})
}

func (s *ServerModel) WarehouseRecentKirimList(c *gin.Context) {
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

	items, err := s.Store.Repo().ListRecentWarehouseKirimItems(c.Request.Context(), id, 10)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"warehouse": warehouse,
		"kirim":     items,
	})
}

func (s *ServerModel) DispatchWarehouseChiqim(c *gin.Context) {
	warehouseID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || warehouseID <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	var request models.AcceptWarehouseChiqimRequest
	if err := c.ShouldBindJSON(&request); err != nil || len(request.NormalizedLines()) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	// Fura tanlangan bo'lsa nomer/haydovchi ma'lumotnomadan olinadi.
	if request.TruckID > 0 {
		truck, ok := s.requireTruck(c, request.TruckID)
		if !ok {
			return
		}
		request.CarNumber = truck.PlateNumber
		request.DriverName = truck.DriverName
		request.DriverPhone = truck.DriverPhone
	}

	userID, _ := c.Get("user_id")
	dispatchedBy, _ := userID.(int64)

	gdnID, err := s.Store.Repo().DispatchWarehouseChiqim(
		c.Request.Context(),
		warehouseID,
		request,
		dispatchedBy,
	)
	if err != nil {
		switch err {
		case sql.ErrNoRows:
			c.JSON(http.StatusNotFound, gin.H{"error": "balance item not found"})
		case store.ErrInvalidChiqimQuantities:
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid chiqim quantity"})
		case store.ErrBalanceNotAvailable:
			c.JSON(http.StatusConflict, gin.H{"error": "balance item not available"})
		case store.ErrChiqimReceiverRequired:
			c.JSON(http.StatusBadRequest, gin.H{"error": "chiqim receiver required"})
		case store.ErrChiqimReceiverNotFound:
			c.JSON(http.StatusBadRequest, gin.H{"error": "chiqim receiver not found"})
		case store.ErrChiqimTransportRequired:
			c.JSON(http.StatusBadRequest, gin.H{"error": "chiqim transport required"})
		default:
			s.abortDB(c, err)
		}
		return
	}

	warehouse, err := s.Store.Repo().GetWarehouseByID(c.Request.Context(), warehouseID)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":   "cargo dispatched",
		"gdn_id":    gdnID,
		"warehouse": warehouse,
	})
}

func (s *ServerModel) WarehouseRecentChiqimList(c *gin.Context) {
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

	items, err := s.Store.Repo().ListRecentWarehouseChiqimItems(c.Request.Context(), id, 10)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"warehouse": warehouse,
		"chiqim":    items,
	})
}

func (s *ServerModel) WarehouseKirimTransactionsList(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	limit := 0
	if rawLimit := strings.TrimSpace(c.Query("limit")); rawLimit != "" {
		parsedLimit, err := strconv.Atoi(rawLimit)
		if err != nil || parsedLimit < 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
		limit = parsedLimit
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

	items, err := s.Store.Repo().ListWarehouseKirimTransactions(c.Request.Context(), id, limit)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"warehouse":    warehouse,
		"transactions": items,
	})
}

func (s *ServerModel) WarehouseExceptionsList(c *gin.Context) {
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

	limit := 0
	if rawLimit := strings.TrimSpace(c.Query("limit")); rawLimit != "" {
		parsedLimit, err := strconv.Atoi(rawLimit)
		if err != nil || parsedLimit < 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
		limit = parsedLimit
	}

	var cargoItemID int64
	if rawCargo := strings.TrimSpace(c.Query("cargo_item_id")); rawCargo != "" {
		parsedCargo, err := strconv.ParseInt(rawCargo, 10, 64)
		if err != nil || parsedCargo <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
		cargoItemID = parsedCargo
	}

	openOnly := strings.EqualFold(strings.TrimSpace(c.Query("open_only")), "1") ||
		strings.EqualFold(strings.TrimSpace(c.Query("open_only")), "true")

	items, err := s.Store.Repo().ListWarehouseExceptions(
		c.Request.Context(),
		id,
		store.WarehouseExceptionFilter{
			Status:        strings.TrimSpace(c.Query("status")),
			ExceptionCode: strings.TrimSpace(c.Query("code")),
			CargoItemID:   cargoItemID,
			OpenOnly:      openOnly,
			FromDate:      strings.TrimSpace(c.Query("from")),
			ToDate:        strings.TrimSpace(c.Query("to")),
			Limit:         limit,
		},
	)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"exceptions": items})
}

func (s *ServerModel) ResolveWarehouseException(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	var request models.ResolveWarehouseExceptionRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	userID, _ := c.Get("user_id")
	resolvedBy, _ := userID.(int64)

	if err := s.Store.Repo().ResolveWarehouseException(
		c.Request.Context(),
		id,
		request.Status,
		strings.TrimSpace(request.ResolutionComment),
		resolvedBy,
	); err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "exception not found"})
			return
		}
		if err == store.ErrInvalidExceptionCode {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid exception status"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "exception updated"})
}

func (s *ServerModel) AgentsList(c *gin.Context) {
	agentType := strings.TrimSpace(c.Query("type"))
	if agentType != "" && agentType != models.AgentTypeTracking && agentType != models.AgentTypeTransfer {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	items, err := s.Store.Repo().ListAgents(c.Request.Context(), agentType)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"agents": items})
}

func (s *ServerModel) CreateAgent(c *gin.Context) {
	var request models.CreateAgentRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	request.Name = strings.TrimSpace(request.Name)
	request.AgentType = strings.TrimSpace(request.AgentType)
	if request.Name == "" ||
		(request.AgentType != models.AgentTypeTracking && request.AgentType != models.AgentTypeTransfer) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	item, err := s.Store.Repo().CreateAgent(c.Request.Context(), request.Name, request.AgentType)
	if err != nil {
		if strings.Contains(err.Error(), "unique") || strings.Contains(err.Error(), "duplicate") {
			c.JSON(http.StatusConflict, gin.H{"error": "agent already exists"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"agent": item})
}

func (s *ServerModel) DeleteAgent(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	if err := s.Store.Repo().DeleteAgent(c.Request.Context(), id); err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "agent not found"})
			return
		}
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "agent deleted"})
}
