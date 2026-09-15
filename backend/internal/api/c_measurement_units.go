package api

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
)

func (s *ServerModel) MeasurementUnitsList(c *gin.Context) {
	units, err := s.Store.Repo().ListMeasurementUnits(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"units": units})
}

func (s *ServerModel) CreateMeasurementUnit(c *gin.Context) {
	var request models.CreateMeasurementUnitRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	unit, err := s.Store.Repo().CreateMeasurementUnit(
		c.Request.Context(),
		request.Name,
		request.ShortName,
	)
	if err != nil {
		if strings.Contains(err.Error(), "unique") || strings.Contains(err.Error(), "duplicate") {
			c.JSON(http.StatusConflict, gin.H{"error": "short name already exists"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"unit": unit})
}

func (s *ServerModel) DeleteMeasurementUnit(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	err = s.Store.Repo().DeleteMeasurementUnit(c.Request.Context(), id)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "unit not found"})
			return
		}
		if strings.Contains(err.Error(), "foreign key") {
			c.JSON(http.StatusConflict, gin.H{"error": "unit in use"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "unit deleted"})
}
