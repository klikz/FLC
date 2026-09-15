package api

import (
	"database/sql"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
)

func (s *ServerModel) ZayavkaStatusesList(c *gin.Context) {
	items, err := s.Store.Repo().ListZayavkaStatuses(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"statuses": items})
}

func (s *ServerModel) CreateZayavkaStatus(c *gin.Context) {
	var request models.CreateZayavkaStatusRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	request.Code = strings.TrimSpace(strings.ToLower(request.Code))
	request.Name = strings.TrimSpace(request.Name)
	request.Color = strings.TrimSpace(request.Color)
	if request.Code == "" || request.Name == "" || request.Color == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}
	if request.LoadRule != nil {
		rule := strings.TrimSpace(strings.ToLower(*request.LoadRule))
		if rule == "" {
			request.LoadRule = nil
		} else if rule != "none" && rule != "partial" && rule != "full" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid load rule"})
			return
		} else {
			request.LoadRule = &rule
		}
	}

	item, err := s.Store.Repo().CreateZayavkaStatus(c.Request.Context(), request)
	if err != nil {
		if strings.Contains(err.Error(), "unique") || strings.Contains(err.Error(), "duplicate") {
			c.JSON(http.StatusConflict, gin.H{"error": "status already exists"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": item})
}

func (s *ServerModel) DeleteZayavkaStatus(c *gin.Context) {
	code := strings.TrimSpace(strings.ToLower(c.Param("code")))
	if code == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	err := s.Store.Repo().DeleteZayavkaStatus(c.Request.Context(), code)
	if err != nil {
		if err == sql.ErrNoRows {
			c.JSON(http.StatusNotFound, gin.H{"error": "status not found"})
			return
		}
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "status deleted"})
}
