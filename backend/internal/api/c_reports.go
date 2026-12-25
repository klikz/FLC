package api

import (
	"database/sql"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
	"logistics-backend/internal/store"
)

func (s *ServerModel) AgentLedgerReport(c *gin.Context) {
	filter := store.AgentLedgerFilter{
		From: strings.TrimSpace(c.Query("from")),
		To:   strings.TrimSpace(c.Query("to")),
	}
	if agentIDRaw := strings.TrimSpace(c.Query("agent_id")); agentIDRaw != "" {
		agentID, err := strconv.ParseInt(agentIDRaw, 10, 64)
		if err != nil || agentID <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
			return
		}
		filter.AgentID = agentID
	}

	report, err := s.Store.Repo().AgentLedgerReport(c.Request.Context(), filter)
	if err != nil {
		s.abortDB(c, err)
		return
	}

	c.JSON(http.StatusOK, report)
}

func (s *ServerModel) ZayavkaReport(c *gin.Context) {
	filter := models.ZayavkaReportFilter{
		DateFrom: strings.TrimSpace(c.Query("date_from")),
		DateTo:   strings.TrimSpace(c.Query("date_to")),
		Status:   strings.TrimSpace(c.Query("status")),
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
	if raw := strings.TrimSpace(c.Query("receiver_id")); raw != "" {
		receiverID, err := strconv.ParseInt(raw, 10, 64)
		if err != nil || receiverID < 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid receiver_id"})
			return
		}
		filter.ReceiverID = receiverID
	}

	report, err := s.Store.Repo().ListZayavkaReport(c.Request.Context(), filter)
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, report)
}

func (s *ServerModel) ZayavkaReportDetail(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid payload"})
		return
	}

	detail, err := s.Store.Repo().ZayavkaReportDetail(c.Request.Context(), id)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			c.JSON(http.StatusNotFound, gin.H{"error": "zayavka not found"})
			return
		}
		s.abortDB(c, err)
		return
	}
	c.JSON(http.StatusOK, detail)
}
