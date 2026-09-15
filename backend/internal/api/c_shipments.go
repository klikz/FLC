package api

import (
	"github.com/gin-gonic/gin"
)

func (s *ServerModel) Shipments(c *gin.Context) {
	shipments, err := s.Store.Repo().ListShipments(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(200, gin.H{"shipments": shipments})
}

func (s *ServerModel) AdminDashboard(c *gin.Context) {
	metrics, err := s.Store.Repo().DashboardMetrics(c.Request.Context())
	if err != nil {
		s.abortDB(c, err)
		return
	}
	c.JSON(200, gin.H{"metrics": metrics})
}
