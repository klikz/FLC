package api

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
)

func (s *ServerModel) UzbekistanTruckSettingsGet(c *gin.Context) {
	item, err := s.Store.Repo().GetUzbekistanTruckSettings(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"settings": item})
}

func (s *ServerModel) UzbekistanTruckSettingsUpdate(c *gin.Context) {
	var request models.UpdateUzbekistanTruckSettingsRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	item, err := s.Store.Repo().UpdateUzbekistanTruckSettings(c.Request.Context(), request)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"settings": item})
}
