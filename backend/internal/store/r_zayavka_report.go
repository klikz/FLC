package store

import (
	"context"
	"database/sql"
	"time"

	"logistics-backend/internal/models"
)

// ListZayavkaReport — zayavkalar ro'yxati: tender, chiqim (cargo_unit_costs yig'indisi) va farq.
func (r *Repo) ListZayavkaReport(ctx context.Context, filter models.ZayavkaReportFilter) (models.ZayavkaReportResponse, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT z.id, z.general_name, z.type,
		        COALESCE(s.name, ''),
		        COALESCE(z.receiver_id, 0), COALESCE(rcv.name, ''),
		        COALESCE(rg.name, ''),
		        z.status, COALESCE(st.name, z.status), COALESCE(st.color, '#9a9a9a'),
		        z.cargo_ready_at, z.created_at,
		        (SELECT COUNT(*) FROM zayavka_cargo_items ci WHERE ci.zayavka_id = z.id),
		        z.tender_amount_usd, z.tender_amount_cny,
		        COALESCE(cost.spent_usd, 0), COALESCE(cost.spent_cny, 0)
		 FROM zayavkas z
		 LEFT JOIN suppliers s ON s.id = z.supplier_id
		 LEFT JOIN receivers rcv ON rcv.id = z.receiver_id
		 LEFT JOIN regions rg ON rg.id = z.region_id
		 LEFT JOIN zayavka_statuses st ON st.code = z.status AND st.deleted_at IS NULL
		 LEFT JOIN (
		     SELECT ci.zayavka_id, SUM(c.amount_usd) AS spent_usd, SUM(c.amount_cny) AS spent_cny
		     FROM cargo_unit_costs c
		     JOIN zayavka_cargo_items ci ON ci.id = c.cargo_item_id
		     GROUP BY ci.zayavka_id
		 ) cost ON cost.zayavka_id = z.id
		 WHERE ($1::text = '' OR z.created_at::date >= NULLIF($1::text, '')::date)
		   AND ($2::text = '' OR z.created_at::date <= NULLIF($2::text, '')::date)
		   AND ($3::bigint = 0 OR z.receiver_id = $3)
		   AND ($4::text = '' OR z.status = $4)
		 ORDER BY z.created_at DESC, z.id DESC
		 LIMIT 1000`,
		filter.DateFrom,
		filter.DateTo,
		filter.ReceiverID,
		filter.Status,
	)
	if err != nil {
		return models.ZayavkaReportResponse{}, err
	}
	defer rows.Close()

	response := models.ZayavkaReportResponse{Items: make([]models.ZayavkaReportRow, 0)}
	for rows.Next() {
		var item models.ZayavkaReportRow
		var cargoReadyAt sql.NullTime
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.GeneralName,
			&item.Type,
			&item.SupplierName,
			&item.ReceiverID,
			&item.ReceiverName,
			&item.RegionName,
			&item.Status,
			&item.StatusName,
			&item.StatusColor,
			&cargoReadyAt,
			&createdAt,
			&item.PositionCount,
			&item.TenderAmountUSD,
			&item.TenderAmountCNY,
			&item.SpentUSD,
			&item.SpentCNY,
		); err != nil {
			return models.ZayavkaReportResponse{}, err
		}
		if cargoReadyAt.Valid {
			item.CargoReadyAt = cargoReadyAt.Time.Format(time.RFC3339)
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		item.SpentUSD = roundMoney(item.SpentUSD)
		item.SpentCNY = roundMoney(item.SpentCNY)
		item.DiffUSD = roundMoney(item.TenderAmountUSD - item.SpentUSD)
		item.DiffCNY = roundMoney(item.TenderAmountCNY - item.SpentCNY)

		summary := &response.Summary
		summary.Count++
		summary.TenderUSD += item.TenderAmountUSD
		summary.TenderCNY += item.TenderAmountCNY
		summary.SpentUSD += item.SpentUSD
		summary.SpentCNY += item.SpentCNY
		response.Items = append(response.Items, item)
	}
	if err := rows.Err(); err != nil {
		return models.ZayavkaReportResponse{}, err
	}

	summary := &response.Summary
	summary.TenderUSD = roundMoney(summary.TenderUSD)
	summary.TenderCNY = roundMoney(summary.TenderCNY)
	summary.SpentUSD = roundMoney(summary.SpentUSD)
	summary.SpentCNY = roundMoney(summary.SpentCNY)
	summary.DiffUSD = roundMoney(summary.TenderUSD - summary.SpentUSD)
	summary.DiffCNY = roundMoney(summary.TenderCNY - summary.SpentCNY)
	return response, nil
}

// splitCostComponents yozuv summasini manba (tracking/transfer) tarkibiga proporsional bo'ladi:
// ombor (amount), agent (agent_amount), qo'shimcha (extra_costs). Yaxlitlash qoldig'i qo'shimchaga tushadi,
// shuning uchun ombor + agent + qo'shimcha = jami.
func splitCostComponents(total, warehouse, agent, extra float64) (float64, float64, float64) {
	base := warehouse + agent + extra
	if total == 0 || base <= 0 {
		return 0, 0, roundMoney(total)
	}
	warehousePart := roundMoney(total * warehouse / base)
	agentPart := roundMoney(total * agent / base)
	return warehousePart, agentPart, roundMoney(total - warehousePart - agentPart)
}

// ZayavkaReportDetail — zayavka to'liq ma'lumoti, pozitsiyalar va har bir chiqim yozuvi.
func (r *Repo) ZayavkaReportDetail(ctx context.Context, id int64) (models.ZayavkaReportDetail, error) {
	zayavka, err := r.GetZayavkaByID(ctx, id)
	if err != nil {
		return models.ZayavkaReportDetail{}, err
	}
	cargoItems, err := r.GetZayavkaCargoItems(ctx, id)
	if err != nil {
		return models.ZayavkaReportDetail{}, err
	}

	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT c.id, c.cargo_item_id, ci.name, COALESCE(ci.model, ''), COALESCE(mu.short_name, ''),
		        COALESCE(c.tracking_id, 0), COALESCE(c.warehouse_transfer_id, 0),
		        COALESCE(t.car_number, wt.car_number, ''),
		        COALESCE(t.loading_date, wt.loading_date),
		        COALESCE(a.name, ''),
		        COALESCE(tw.name, ww.name, ''),
		        c.shipped_quantity, c.amount_usd, c.amount_cny,
		        c.unit_cost, COALESCE(c.unit_cost_cny, 0),
		        COALESCE(t.amount_usd, wt.amount_usd, 0), COALESCE(t.amount_cny, wt.amount_cny, 0),
		        COALESCE(t.agent_amount_usd, wt.agent_amount_usd, 0), COALESCE(t.agent_amount_cny, wt.agent_amount_cny, 0),
		        COALESCE(t.extra_costs_usd, wt.extra_costs_usd, 0), COALESCE(t.extra_costs_cny, wt.extra_costs_cny, 0),
		        c.created_at
		 FROM cargo_unit_costs c
		 JOIN zayavka_cargo_items ci ON ci.id = c.cargo_item_id
		 LEFT JOIN measurement_units mu ON mu.id = ci.measurement_unit_id
		 LEFT JOIN agents a ON a.id = c.agent_id
		 LEFT JOIN trackings t ON t.id = c.tracking_id
		 LEFT JOIN warehouses tw ON tw.id = t.warehouse_id
		 LEFT JOIN warehouse_transfers wt ON wt.id = c.warehouse_transfer_id
		 LEFT JOIN warehouses ww ON ww.id = wt.to_warehouse_id
		 WHERE ci.zayavka_id = $1
		 ORDER BY COALESCE(t.loading_date, wt.loading_date) NULLS LAST, c.created_at, c.id`,
		id,
	)
	if err != nil {
		return models.ZayavkaReportDetail{}, err
	}
	defer rows.Close()

	detail := models.ZayavkaReportDetail{
		Zayavka:   zayavka,
		Positions: make([]models.ZayavkaReportPosition, 0, len(cargoItems)),
		Lines:     make([]models.ZayavkaReportCostLine, 0),
	}
	byCargo := make(map[int64]*models.ZayavkaCostBreakdown)
	lineCount := make(map[int64]int)
	for rows.Next() {
		var line models.ZayavkaReportCostLine
		var trackingID, transferID int64
		var loadingDate sql.NullTime
		var createdAt time.Time
		var whUSD, whCNY, agUSD, agCNY, exUSD, exCNY float64
		if err := rows.Scan(
			&line.ID,
			&line.CargoItemID,
			&line.CargoName,
			&line.CargoModel,
			&line.MeasurementUnit,
			&trackingID,
			&transferID,
			&line.CarNumber,
			&loadingDate,
			&line.AgentName,
			&line.WarehouseName,
			&line.ShippedQuantity,
			&line.TotalUSD,
			&line.TotalCNY,
			&line.UnitCostUSD,
			&line.UnitCostCNY,
			&whUSD, &whCNY,
			&agUSD, &agCNY,
			&exUSD, &exCNY,
			&createdAt,
		); err != nil {
			return models.ZayavkaReportDetail{}, err
		}
		if trackingID > 0 {
			line.Kind = "tracking"
			line.SourceID = trackingID
		} else {
			line.Kind = "transfer"
			line.SourceID = transferID
		}
		if loadingDate.Valid {
			line.LoadingDate = loadingDate.Time.Format("2006-01-02")
		}
		line.CreatedAt = createdAt.Format(time.RFC3339)
		line.TotalUSD = roundMoney(line.TotalUSD)
		line.TotalCNY = roundMoney(line.TotalCNY)
		line.WarehouseUSD, line.AgentUSD, line.ExtraUSD = splitCostComponents(line.TotalUSD, whUSD, agUSD, exUSD)
		line.WarehouseCNY, line.AgentCNY, line.ExtraCNY = splitCostComponents(line.TotalCNY, whCNY, agCNY, exCNY)

		agg, ok := byCargo[line.CargoItemID]
		if !ok {
			agg = &models.ZayavkaCostBreakdown{}
			byCargo[line.CargoItemID] = agg
		}
		agg.Add(line.ZayavkaCostBreakdown)
		lineCount[line.CargoItemID]++
		detail.Totals.Add(line.ZayavkaCostBreakdown)
		detail.Lines = append(detail.Lines, line)
	}
	if err := rows.Err(); err != nil {
		return models.ZayavkaReportDetail{}, err
	}

	for _, item := range cargoItems {
		position := models.ZayavkaReportPosition{
			CargoItemID:     item.ID,
			Name:            item.Name,
			Model:           item.Model,
			Batch:           item.Batch,
			MeasurementUnit: item.MeasurementUnit,
			Quantity:        item.Quantity,
			ShippedQuantity: item.ShippedQuantity,
			Weight:          item.Weight,
			VolumeM3:        item.VolumeM3,
			LocationStatus:  item.LocationStatus,
			CostLineCount:   lineCount[item.ID],
		}
		if agg, ok := byCargo[item.ID]; ok {
			position.ZayavkaCostBreakdown = roundBreakdown(*agg)
		}
		if item.Quantity > 0 {
			position.AvgUnitCostUSD = position.TotalUSD / item.Quantity
			position.AvgUnitCostCNY = position.TotalCNY / item.Quantity
		}
		detail.Positions = append(detail.Positions, position)
	}

	detail.Totals = roundBreakdown(detail.Totals)
	detail.DiffUSD = roundMoney(zayavka.TenderAmountUSD - detail.Totals.TotalUSD)
	detail.DiffCNY = roundMoney(zayavka.TenderAmountCNY - detail.Totals.TotalCNY)
	return detail, nil
}

func roundBreakdown(b models.ZayavkaCostBreakdown) models.ZayavkaCostBreakdown {
	return models.ZayavkaCostBreakdown{
		WarehouseUSD: roundMoney(b.WarehouseUSD),
		WarehouseCNY: roundMoney(b.WarehouseCNY),
		AgentUSD:     roundMoney(b.AgentUSD),
		AgentCNY:     roundMoney(b.AgentCNY),
		ExtraUSD:     roundMoney(b.ExtraUSD),
		ExtraCNY:     roundMoney(b.ExtraCNY),
		TotalUSD:     roundMoney(b.TotalUSD),
		TotalCNY:     roundMoney(b.TotalCNY),
	}
}
