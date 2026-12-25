package api

import (
	"github.com/gin-gonic/gin"

	"logistics-backend/internal/models"
)

const (
	financeViewTrackingAmounts = "/api/finance/view-tracking-amounts"
	financeViewWarehouseCosts  = "/api/finance/view-warehouse-costs"
	// zayavkaRenameRoute — yuk ortilgandan keyin faqat nom/model/izoh tahrirlash ruhsati.
	zayavkaRenameRoute = "/api/zayavkas/:id/rename"
)

func (s *ServerModel) userHasRoute(c *gin.Context, route string) bool {
	if s.currentRole(c) == "admin" {
		return true
	}
	userID := c.GetInt64("user_id")
	if userID <= 0 {
		return false
	}
	ok, err := s.Store.Repo().UserHasRoute(c.Request.Context(), userID, route)
	return err == nil && ok
}

func (s *ServerModel) canViewTrackingAmounts(c *gin.Context) bool {
	if s.userHasRoute(c, financeViewTrackingAmounts) {
		return true
	}
	// Tracking yaratish/ko'rish ruxsati berilgan bo'lsa summa ham ochiladi.
	return s.userHasRoute(c, "/api/trackings") || s.userHasRoute(c, "/api/trackings/:id")
}

func (s *ServerModel) canViewWarehouseCosts(c *gin.Context) bool {
	if s.userHasRoute(c, financeViewWarehouseCosts) {
		return true
	}
	return s.userHasRoute(c, "/api/warehouses/:id/balance") ||
		s.userHasRoute(c, "/api/warehouses/:id/balance/:balanceItemId") ||
		s.userHasRoute(c, "/api/warehouse-transfers") ||
		s.userHasRoute(c, "/api/warehouse-transfers/:id")
}

func maskTrackingMoney(tracking *models.Tracking) {
	if tracking == nil {
		return
	}
	tracking.AmountUSD = 0
	tracking.ExtraCostsUSD = 0
	tracking.AmountCNY = 0
	tracking.ExtraCostsCNY = 0
}

func maskTrackingCargoMoney(items []models.TrackingCargoItem) {
	for i := range items {
		items[i].AmountUSD = 0
		items[i].AmountCNY = 0
		items[i].UsdCnyRate = 0
	}
}

func maskBalanceItemMoney(item *models.WarehouseBalanceItem) {
	if item == nil {
		return
	}
	item.TotalCostUSD = 0
	item.AvgUnitCostUSD = 0
}

func maskBalanceItemsMoney(items []models.WarehouseBalanceItem) {
	for i := range items {
		maskBalanceItemMoney(&items[i])
	}
}

func maskCostSummary(summary *models.CargoCostSummary) {
	if summary == nil {
		return
	}
	summary.TotalCostUSD = 0
	summary.TotalCostCNY = 0
	summary.AvgUnitCostUSD = 0
}

func maskTransferMoney(transfer *models.WarehouseTransfer) {
	if transfer == nil {
		return
	}
	transfer.AmountUSD = 0
	transfer.ExtraCostsUSD = 0
	transfer.AmountCNY = 0
	transfer.ExtraCostsCNY = 0
	for i := range transfer.Lines {
		transfer.Lines[i].AmountUSD = 0
	}
}
