package api

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
)

// Dashboard: bosh sahifa umumiy ko'rinishi. Har bir bo'lim faqat tegishli sahifaga ruxsati
// bor foydalanuvchiga qaytariladi (admin hammasini ko'radi).
func (s *ServerModel) Dashboard(c *gin.Context) {
	ctx := c.Request.Context()
	repo := s.Store.Repo()
	resp := models.DashboardResponse{}
	var err error

	if s.userHasAnyRoute(c, "/api/trackings", "/api/warehouse-transfers/in-transit") {
		if resp.Trucks, err = repo.DashboardTrucks(ctx); err != nil {
			s.abortDB(c, err)
			return
		}
	}
	if s.userHasAnyRoute(c, "/api/warehouses", "/api/warehouses/:id/balance") {
		if resp.Warehouses, err = repo.DashboardWarehouses(ctx); err != nil {
			s.abortDB(c, err)
			return
		}
	}
	if s.userHasAnyRoute(c, "/api/cash-movements/summary", "/api/cash-movements/payable", "/api/cash-movements/receiver-unpaid") {
		if resp.Finance, err = repo.DashboardFinance(ctx); err != nil {
			s.abortDB(c, err)
			return
		}
	}
	if s.userHasAnyRoute(c, "/api/zayavkas/alerts") {
		if resp.Alerts, err = repo.DashboardAlerts(ctx); err != nil {
			s.abortDB(c, err)
			return
		}
	}
	c.JSON(http.StatusOK, resp)
}

func (s *ServerModel) userHasAnyRoute(c *gin.Context, routes ...string) bool {
	for _, route := range routes {
		if s.userHasRoute(c, route) {
			return true
		}
	}
	return false
}
