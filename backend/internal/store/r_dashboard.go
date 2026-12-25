package store

import (
	"context"
	"sort"

	"logistics-backend/internal/models"
)

const (
	dashboardTruckLimit = 8
	dashboardPartyLimit = 5
	dashboardAlertLimit = 5
)

// DashboardTrucks: yo'ldagi furalar (Xitoy → tashqi tracking va tashqi → ichki transfer).
func (r *Repo) DashboardTrucks(ctx context.Context) (*models.DashboardTrucks, error) {
	trackings, err := r.ListTrackings(ctx)
	if err != nil {
		return nil, err
	}
	transfers, err := r.ListInTransitWarehouseTransfers(ctx)
	if err != nil {
		return nil, err
	}
	items := make([]models.DashboardTruck, 0, len(trackings)+len(transfers))
	for _, t := range trackings {
		items = append(items, models.DashboardTruck{
			Kind: models.DashboardTruckKindTracking, ID: t.ID, CarNumber: t.CarNumber,
			FromName: t.RegionName, ToName: t.WarehouseName, AgentName: t.AgentName,
			LoadingDate: t.LoadingDate, ExpectedArrivalDate: t.ExpectedArrivalDate,
		})
	}
	for _, t := range transfers {
		items = append(items, models.DashboardTruck{
			Kind: models.DashboardTruckKindTransfer, ID: t.ID, CarNumber: t.CarNumber,
			FromName: t.FromWarehouseName, ToName: t.ToWarehouseName, AgentName: t.AgentName,
			LoadingDate: t.LoadingDate, ExpectedArrivalDate: t.ExpectedArrivalDate,
		})
	}
	sortDashboardTrucks(items)
	if len(items) > dashboardTruckLimit {
		items = items[:dashboardTruckLimit]
	}
	return &models.DashboardTrucks{
		ChinaToTashqiCount: len(trackings),
		TashqiToIchkiCount: len(transfers),
		Items:              items,
	}, nil
}

// sortDashboardTrucks: eng yaqin (yoki kechikkan) kelish sanasi birinchi; sanasizlar oxirida.
func sortDashboardTrucks(items []models.DashboardTruck) {
	sort.SliceStable(items, func(i, j int) bool {
		a, b := items[i].ExpectedArrivalDate, items[j].ExpectedArrivalDate
		if (a == "") != (b == "") {
			return a != ""
		}
		if a != b {
			return a < b
		}
		return items[i].LoadingDate < items[j].LoadingDate
	})
}

// DashboardWarehouses: tashqi omborlardagi pozitsiyalar soni (ListWarehouseBalanceItems bilan bir xil shart).
func (r *Repo) DashboardWarehouses(ctx context.Context) (*models.DashboardWarehouses, error) {
	rows, err := r.store.db.QueryContext(ctx, `
		SELECT w.id, w.name,
		       COUNT(b.id),
		       -- Transferda miqdor tashqi balansdan darhol ayriladi, shuning uchun yo'ldagilar
		       -- shu ombordan chiqqan, hali to'liq qabul qilinmagan transfer qatorlaridan sanaladi.
		       COALESCE((
		           SELECT COUNT(*) FROM warehouse_transfer_lines tl
		           JOIN warehouse_transfers wt ON wt.id = tl.transfer_id
		           WHERE wt.from_warehouse_id = w.id AND wt.status IN ($2, $3)
		             AND tl.is_complete = FALSE AND tl.shipped_quantity > tl.received_quantity
		       ), 0),
		       COUNT(DISTINCT b.zayavka_id)
		FROM warehouses w
		LEFT JOIN warehouse_balance_items b
		       ON b.warehouse_id = w.id AND b.status = 'omborda' AND b.quantity > 0
		WHERE w.deleted_at IS NULL AND w.warehouse_type = $1
		GROUP BY w.id, w.name
		ORDER BY w.name`, models.WarehouseTypeTashqi,
		models.TransferStatusInTransit, models.TransferStatusPartiallyReceived)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := &models.DashboardWarehouses{Items: make([]models.DashboardWarehouse, 0)}
	for rows.Next() {
		var w models.DashboardWarehouse
		if err := rows.Scan(&w.ID, &w.Name, &w.PositionCount, &w.InTransitPositionCount, &w.ZayavkaCount); err != nil {
			return nil, err
		}
		out.PositionTotal += w.PositionCount
		out.InTransitPositionTotal += w.InTransitPositionCount
		out.Items = append(out.Items, w)
	}
	return out, rows.Err()
}

// DashboardFinance: kassa balansi, agentlarga qarz (to'lanmagan) va mijozlar qarzi.
func (r *Repo) DashboardFinance(ctx context.Context) (*models.DashboardFinance, error) {
	summary, err := r.buildAdvanceSummary(ctx)
	if err != nil {
		return nil, err
	}
	payable, err := r.ListCashPayableItems(ctx, 0)
	if err != nil {
		return nil, err
	}
	parties, err := r.listReceiverParties(ctx)
	if err != nil {
		return nil, err
	}

	out := &models.DashboardFinance{
		CashBalanceUSD: summary.BalanceUSD,
		CashBalanceCNY: summary.BalanceCNY,
		AgentDebtUSD:   payable.UnpaidTotalUSD,
		AgentDebtCNY:   payable.UnpaidTotalCNY,
	}

	agents := make(map[int64]*models.DashboardParty)
	order := make([]int64, 0)
	for _, item := range payable.Items {
		usd, cny := positiveMoney(item.AgentRemainingUSD), positiveMoney(item.AgentRemainingCNY)
		if usd == 0 && cny == 0 {
			continue
		}
		p, ok := agents[item.AgentID]
		if !ok {
			p = &models.DashboardParty{ID: item.AgentID, Name: item.AgentName}
			agents[item.AgentID] = p
			order = append(order, item.AgentID)
		}
		p.AmountUSD += usd
		p.AmountCNY += cny
	}
	topAgents := make([]models.DashboardParty, 0, len(order))
	for _, id := range order {
		p := agents[id]
		p.AmountUSD, p.AmountCNY = roundMoney(p.AmountUSD), roundMoney(p.AmountCNY)
		topAgents = append(topAgents, *p)
	}
	out.TopAgents = topDashboardParties(topAgents)

	clients := make([]models.DashboardParty, 0)
	for _, p := range parties {
		if p.DebtUSD <= 0.004 && p.DebtCNY <= 0.004 {
			continue
		}
		out.ClientDebtUSD += positiveMoney(p.DebtUSD)
		out.ClientDebtCNY += positiveMoney(p.DebtCNY)
		clients = append(clients, models.DashboardParty{
			ID: p.ID, Name: p.Name, AmountUSD: positiveMoney(p.DebtUSD), AmountCNY: positiveMoney(p.DebtCNY),
		})
	}
	out.ClientDebtUSD, out.ClientDebtCNY = roundMoney(out.ClientDebtUSD), roundMoney(out.ClientDebtCNY)
	out.TopClients = topDashboardParties(clients)
	return out, nil
}

func positiveMoney(v float64) float64 {
	if v > 0.004 {
		return v
	}
	return 0
}

func topDashboardParties(items []models.DashboardParty) []models.DashboardParty {
	sort.SliceStable(items, func(i, j int) bool {
		if items[i].AmountUSD != items[j].AmountUSD {
			return items[i].AmountUSD > items[j].AmountUSD
		}
		return items[i].AmountCNY > items[j].AmountCNY
	})
	if len(items) > dashboardPartyLimit {
		items = items[:dashboardPartyLimit]
	}
	return items
}

// DashboardAlerts: ochiq muammolar (kechikkan furalar va ombor istisnolari), birinchi bir nechtasi.
func (r *Repo) DashboardAlerts(ctx context.Context) (*models.DashboardAlerts, error) {
	alerts, err := r.ListZayavkaAlerts(ctx)
	if err != nil {
		return nil, err
	}
	overdue := alerts.OverdueArrivals
	if overdue == nil {
		overdue = make([]models.ZayavkaAlertOverdueItem, 0)
	}
	if len(overdue) > dashboardAlertLimit {
		overdue = overdue[:dashboardAlertLimit]
	}
	exceptions := alerts.OpenExceptions
	if exceptions == nil {
		exceptions = make([]models.WarehouseException, 0)
	}
	if len(exceptions) > dashboardAlertLimit {
		exceptions = exceptions[:dashboardAlertLimit]
	}
	return &models.DashboardAlerts{
		Summary: alerts.Summary, OverdueArrivals: overdue, OpenExceptions: exceptions,
	}, nil
}
