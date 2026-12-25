package api

import (
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
	"logistics-backend/internal/store"
)

func parseCashFilter(c *gin.Context) (store.CashMovementFilter, bool) {
	filter := store.CashMovementFilter{
		Direction: strings.TrimSpace(c.Query("direction")),
		Kind:      strings.TrimSpace(c.Query("kind")),
		From:      strings.TrimSpace(c.Query("from")),
		To:        strings.TrimSpace(c.Query("to")),
		IncludeVoided: strings.TrimSpace(c.Query("include_voided")) == "1" ||
			strings.EqualFold(strings.TrimSpace(c.Query("include_voided")), "true"),
	}
	if kindsRaw := strings.TrimSpace(c.Query("kinds")); kindsRaw != "" {
		parts := strings.Split(kindsRaw, ",")
		filter.Kinds = make([]string, 0, len(parts))
		for _, p := range parts {
			p = strings.TrimSpace(p)
			if p != "" {
				filter.Kinds = append(filter.Kinds, p)
			}
		}
	}
	if receiverIDRaw := strings.TrimSpace(c.Query("receiver_id")); receiverIDRaw != "" {
		receiverID, err := strconv.ParseInt(receiverIDRaw, 10, 64)
		if err != nil || receiverID <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return filter, false
		}
		filter.ReceiverID = receiverID
	}
	if agentIDRaw := strings.TrimSpace(c.Query("agent_id")); agentIDRaw != "" {
		agentID, err := strconv.ParseInt(agentIDRaw, 10, 64)
		if err != nil || agentID <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return filter, false
		}
		filter.AgentID = agentID
	}
	if warehouseIDRaw := strings.TrimSpace(c.Query("warehouse_id")); warehouseIDRaw != "" {
		warehouseID, err := strconv.ParseInt(warehouseIDRaw, 10, 64)
		if err != nil || warehouseID <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return filter, false
		}
		filter.WarehouseID = warehouseID
	}
	return filter, true
}

func defaultKirimKinds(filter *store.CashMovementFilter) {
	if filter.Kind == "" && len(filter.Kinds) == 0 {
		filter.Kinds = []string{
			models.CashKindReceiverAdvanceIn,
			models.CashKindReceiverTrackingIn,
			models.CashKindReceiverAdvanceApply,
			models.CashKindReceiverIn,
		}
	}
}

func defaultChiqimKinds(filter *store.CashMovementFilter) {
	if filter.Kind == "" && len(filter.Kinds) == 0 {
		filter.Kinds = []string{
			models.CashKindAgentPaymentOut,
			models.CashKindAgentAdvanceGrant,
			models.CashKindAgentAdvanceApply,
		}
	}
}

func isKirimCashKind(kind string) bool {
	switch kind {
	case models.CashKindReceiverIn,
		models.CashKindReceiverAdvanceIn,
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply:
		return true
	default:
		return false
	}
}

func isChiqimCashKind(kind string) bool {
	switch kind {
	case models.CashKindAgentPaymentOut,
		models.CashKindAgentAdvanceGrant,
		models.CashKindAgentAdvanceApply:
		return true
	default:
		return false
	}
}

func isOmborCashKind(kind string) bool {
	return kind == models.CashKindWarehousePaymentOut
}

func defaultOmborKinds(filter *store.CashMovementFilter) {
	if filter.Kind == "" && len(filter.Kinds) == 0 {
		filter.Kinds = []string{models.CashKindWarehousePaymentOut}
	}
}

func (s *ServerModel) CashMovementsList(c *gin.Context) {
	filter, ok := parseCashFilter(c)
	if !ok {
		return
	}
	response, err := s.Store.Repo().ListCashMovements(c.Request.Context(), filter)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) CashMovementsKirimList(c *gin.Context) {
	filter, ok := parseCashFilter(c)
	if !ok {
		return
	}
	defaultKirimKinds(&filter)
	response, err := s.Store.Repo().ListCashMovements(c.Request.Context(), filter)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) CashMovementsChiqimList(c *gin.Context) {
	filter, ok := parseCashFilter(c)
	if !ok {
		return
	}
	defaultChiqimKinds(&filter)
	response, err := s.Store.Repo().ListCashMovements(c.Request.Context(), filter)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) CashMovementsOmborList(c *gin.Context) {
	filter, ok := parseCashFilter(c)
	if !ok {
		return
	}
	defaultOmborKinds(&filter)
	response, err := s.Store.Repo().ListCashMovements(c.Request.Context(), filter)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) CashWarehousePayableItems(c *gin.Context) {
	var warehouseID int64
	if raw := strings.TrimSpace(c.Query("warehouse_id")); raw != "" {
		parsed, err := strconv.ParseInt(raw, 10, 64)
		if err != nil || parsed <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
		warehouseID = parsed
	}
	response, err := s.Store.Repo().ListCashWarehousePayableItems(c.Request.Context(), warehouseID)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrInvalidCashMovement):
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cash movement"})
		default:
			s.abortDB(c, err)
		}
		return
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) CashMovementsSummary(c *gin.Context) {
	filter, ok := parseCashFilter(c)
	if !ok {
		return
	}
	summary, err := s.Store.Repo().CashMovementSummary(c.Request.Context(), filter)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, summary)
}

func (s *ServerModel) CashPayableItems(c *gin.Context) {
	var agentID int64
	if agentIDRaw := strings.TrimSpace(c.Query("agent_id")); agentIDRaw != "" {
		parsed, err := strconv.ParseInt(agentIDRaw, 10, 64)
		if err != nil || parsed <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
		agentID = parsed
	}
	response, err := s.Store.Repo().ListCashPayableItems(c.Request.Context(), agentID)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrInvalidCashMovement):
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cash movement"})
		default:
			s.abortDB(c, err)
		}
		return
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) CashPayableDetail(c *gin.Context) {
	kind := strings.TrimSpace(c.Query("kind"))
	id, err := strconv.ParseInt(strings.TrimSpace(c.Query("id")), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	var agentID int64
	if agentIDRaw := strings.TrimSpace(c.Query("agent_id")); agentIDRaw != "" {
		agentID, err = strconv.ParseInt(agentIDRaw, 10, 64)
		if err != nil || agentID <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
	}
	response, err := s.Store.Repo().GetCashPayableDetail(c.Request.Context(), kind, id, agentID)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrInvalidCashMovement):
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cash movement"})
		case errors.Is(err, store.ErrCashMovementNotFound):
			c.JSON(http.StatusNotFound, gin.H{"error": "payable not found"})
		default:
			s.abortDB(c, err)
		}
		return
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) CashWarehousePayableDetail(c *gin.Context) {
	kind := strings.TrimSpace(c.Query("kind"))
	id, err := strconv.ParseInt(strings.TrimSpace(c.Query("id")), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	var warehouseID int64
	if raw := strings.TrimSpace(c.Query("warehouse_id")); raw != "" {
		warehouseID, err = strconv.ParseInt(raw, 10, 64)
		if err != nil || warehouseID <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
	}
	response, err := s.Store.Repo().GetCashWarehousePayableDetail(c.Request.Context(), kind, id, warehouseID)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrInvalidCashMovement):
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cash movement"})
		case errors.Is(err, store.ErrCashMovementNotFound):
			c.JSON(http.StatusNotFound, gin.H{"error": "payable not found"})
		default:
			s.abortDB(c, err)
		}
		return
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) CashReceiverUnpaidItems(c *gin.Context) {
	var receiverID int64
	if receiverIDRaw := strings.TrimSpace(c.Query("receiver_id")); receiverIDRaw != "" {
		var err error
		receiverID, err = strconv.ParseInt(receiverIDRaw, 10, 64)
		if err != nil || receiverID <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
	}
	response, err := s.Store.Repo().ListCashReceiverUnpaidItems(c.Request.Context(), receiverID)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrInvalidCashMovement):
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cash movement"})
		default:
			s.abortDB(c, err)
		}
		return
	}
	c.JSON(http.StatusOK, response)
}

func (s *ServerModel) createCashMovementScoped(
	c *gin.Context,
	allowKind func(string) bool,
) {
	var request models.CreateCashMovementRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		s.abortClient(c, http.StatusBadRequest, "invalid payload")
		return
	}
	kind := strings.TrimSpace(request.Kind)
	if kind == "" {
		switch strings.TrimSpace(request.Direction) {
		case models.CashMovementDirectionIn:
			if request.TrackingID > 0 || request.WarehouseTransferID > 0 {
				kind = models.CashKindReceiverTrackingIn
			} else {
				kind = models.CashKindReceiverAdvanceIn
			}
		case models.CashMovementDirectionOut:
			kind = models.CashKindAgentPaymentOut
		}
		request.Kind = kind
	}
	if kind == "" || !allowKind(kind) {
		s.abortClient(c, http.StatusBadRequest, "invalid cash movement kind for this endpoint")
		return
	}
	userID, _ := c.Get("user_id")
	createdBy, _ := userID.(int64)
	result, err := s.Store.Repo().CreateCashMovement(c.Request.Context(), request, createdBy)
	if err != nil {
		s.abortCashCreateError(c, err)
		return
	}
	respondCashCreated(c, result)
}

func respondCashCreated(c *gin.Context, result models.CreateCashMovementResult) {
	movement := models.CashMovement{}
	if len(result.Movements) > 0 {
		movement = result.Movements[0]
	}
	c.JSON(http.StatusCreated, gin.H{"movement": movement, "movements": result.Movements})
}

func (s *ServerModel) abortCashCreateError(c *gin.Context, err error) {
	var exceeds *store.CashAmountExceedsError
	switch {
	case errors.As(err, &exceeds) && exceeds.Side == models.CashLimitSideAgentAdvance:
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{
			"error":         "agent advance insufficient",
			"code":          "agent_advance_insufficient",
			"side":          exceeds.Side,
			"remaining_usd": exceeds.RemainingUSD,
			"remaining_cny": exceeds.RemainingCNY,
		})
	case errors.As(err, &exceeds):
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{
			"error":         "amount exceeds remaining",
			"code":          "amount_exceeds_remaining",
			"side":          exceeds.Side,
			"remaining_usd": exceeds.RemainingUSD,
			"remaining_cny": exceeds.RemainingCNY,
		})
	case errors.Is(err, store.ErrInvalidMoneyInput):
		s.abortClient(c, http.StatusBadRequest, "invalid amount")
	case errors.Is(err, store.ErrInvalidCashMovement):
		s.abortClient(c, http.StatusBadRequest, "invalid cash movement")
	default:
		s.abortDB(c, err)
	}
}

// ReceiverPay: kompaniya mijoz balansidan agent yoki omborga to'laydi (agent/ombor sahifasidan).
func (s *ServerModel) ReceiverPay(c *gin.Context) {
	var request models.ReceiverPayRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		s.abortClient(c, http.StatusBadRequest, "invalid payload")
		return
	}
	userID, _ := c.Get("user_id")
	createdBy, _ := userID.(int64)
	result, err := s.Store.Repo().PayForReceiver(c.Request.Context(), request, createdBy)
	if err != nil {
		s.abortCashCreateError(c, err)
		return
	}
	respondCashCreated(c, result)
}

func (s *ServerModel) CreateCashMovement(c *gin.Context) {
	s.createCashMovementScoped(c, func(string) bool { return true })
}

func (s *ServerModel) CreateCashMovementKirim(c *gin.Context) {
	s.createCashMovementScoped(c, isKirimCashKind)
}

func (s *ServerModel) CreateCashMovementChiqim(c *gin.Context) {
	s.createCashMovementScoped(c, isChiqimCashKind)
}

func (s *ServerModel) CreateCashMovementOmbor(c *gin.Context) {
	s.createCashMovementScoped(c, isOmborCashKind)
}

func (s *ServerModel) VoidCashMovement(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		s.abortClient(c, http.StatusBadRequest, "invalid payload")
		return
	}
	userID, _ := c.Get("user_id")
	voidedBy, _ := userID.(int64)
	movement, err := s.Store.Repo().VoidCashMovement(c.Request.Context(), id, voidedBy)
	if err != nil {
		switch {
		case errors.Is(err, store.ErrCashMovementNotFound):
			s.abortClient(c, http.StatusNotFound, "cash movement not found")
		case errors.Is(err, store.ErrCashMovementVoided):
			s.abortClient(c, http.StatusConflict, "cash movement already voided")
		case errors.Is(err, store.ErrCashMovementVoidExpired):
			s.abortClient(c, http.StatusConflict, "cash movement void window expired")
		case errors.Is(err, store.ErrAgentAdvanceInUse):
			s.abortClient(c, http.StatusConflict, "agent advance already used")
		default:
			s.abortDB(c, err)
		}
		return
	}
	c.JSON(http.StatusOK, gin.H{"movement": movement})
}
