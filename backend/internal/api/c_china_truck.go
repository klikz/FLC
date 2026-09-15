package api

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
)

func (s *ServerModel) ChinaTruckSettingsGet(c *gin.Context) {
	item, err := s.Store.Repo().GetChinaTruckSettings(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"settings": item})
}

func (s *ServerModel) ChinaTruckSettingsUpdate(c *gin.Context) {
	var request models.UpdateChinaTruckSettingsRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	item, err := s.Store.Repo().UpdateChinaTruckSettings(c.Request.Context(), request)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"settings": item})
}

func (s *ServerModel) CargoUnitCostsList(c *gin.Context) {
	agentID, _ := strconv.ParseInt(c.Query("agent_id"), 10, 64)
	cargoItemID, _ := strconv.ParseInt(c.Query("cargo_item_id"), 10, 64)
	trackingID, _ := strconv.ParseInt(c.Query("tracking_id"), 10, 64)
	warehouseTransferID, _ := strconv.ParseInt(c.Query("warehouse_transfer_id"), 10, 64)
	items, err := s.Store.Repo().ListCargoUnitCosts(
		c.Request.Context(),
		agentID,
		cargoItemID,
		trackingID,
		warehouseTransferID,
	)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}
