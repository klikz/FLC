package api

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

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
