package store

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

type AgentLedgerFilter struct {
	AgentID int64
	From    string
	To      string
}

func validateExceptionAmount(rejectedQuantity, amountUSD float64) error {
	if rejectedQuantity > 0 && amountUSD <= 0 {
		return ErrInvalidExceptionAmount
	}
	if rejectedQuantity == 0 && amountUSD > 0 {
		return ErrInvalidExceptionAmount
	}
	return nil
}

func summarizeAgentLedger(entries []models.AgentLedgerEntry) models.AgentLedgerSummary {
	summary := models.AgentLedgerSummary{}
	for _, item := range entries {
		switch item.Direction {
		case models.AgentLedgerDirectionPlus:
			summary.TotalPlusUSD += item.AmountUSD
			summary.TotalPlusCNY += item.AmountCNY
		case models.AgentLedgerDirectionMinus:
			summary.TotalMinusUSD += item.AmountUSD
			summary.TotalMinusCNY += item.AmountCNY
		}
	}
	summary.BalanceUSD = summary.TotalPlusUSD - summary.TotalMinusUSD
	summary.BalanceCNY = summary.TotalPlusCNY - summary.TotalMinusCNY
	return summary
}

func (r *Repo) insertAgentLedgerEntryTx(
	ctx context.Context,
	tx *sql.Tx,
	entry models.AgentLedgerEntry,
) (int64, error) {
	if entry.AgentID <= 0 {
		return 0, nil
	}
	currency := normalizeCurrency(entry.Currency)
	amountUSD := roundMoney(entry.AmountUSD)
	amountCNY := roundMoney(entry.AmountCNY)
	if amountUSD <= 0.004 && amountCNY <= 0.004 {
		return 0, nil
	}
	if amountCNY > 0.004 && amountUSD <= 0.004 {
		currency = CurrencyCNY
		amountUSD = 0
	} else if amountUSD > 0.004 && amountCNY <= 0.004 {
		currency = CurrencyUSD
		amountCNY = 0
	} else {
		// Ikkalasi ham bor — convert yo'q, ikkalasini saqlaymiz.
		if currency != CurrencyCNY {
			currency = CurrencyUSD
		}
	}
	var id int64
	err := tx.QueryRowContext(
		ctx,
		`INSERT INTO agent_ledger_entries (
			agent_id, entry_type, direction, currency, amount_usd, usd_cny_rate, amount_cny, tracking_id,
			warehouse_exception_id, warehouse_transfer_id, zayavka_id,
			comment, created_by
		) VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, 0), NULLIF($9, 0), NULLIF($10, 0), NULLIF($11, 0), NULLIF($12, ''), NULLIF($13, 0))
		RETURNING id`,
		entry.AgentID,
		entry.EntryType,
		entry.Direction,
		currency,
		amountUSD,
		0.0,
		amountCNY,
		entry.TrackingID,
		entry.WarehouseExceptionID,
		entry.WarehouseTransferID,
		entry.ZayavkaID,
		strings.TrimSpace(entry.Comment),
		entry.CreatedBy,
	).Scan(&id)
	return id, err
}

func (r *Repo) createAgentLedgerEntryTx(
	ctx context.Context,
	tx *sql.Tx,
	entry models.AgentLedgerEntry,
) error {
	_, err := r.insertAgentLedgerEntryTx(ctx, tx, entry)
	return err
}

func (r *Repo) listWarehouseLedgerForAgentReport(
	ctx context.Context,
	filter AgentLedgerFilter,
) ([]models.WarehouseLedgerEntry, error) {
	query := `SELECT e.id, e.warehouse_id, COALESCE(w.name, ''), e.entry_type, e.direction,
	                 e.currency, e.amount_usd, e.usd_cny_rate, e.amount_cny,
	                 COALESCE(e.tracking_id, 0), COALESCE(e.warehouse_transfer_id, 0),
	                 COALESCE(e.zayavka_id, 0), COALESCE(z.general_name, ''),
	                 COALESCE(e.comment, ''), COALESCE(e.created_by, 0), COALESCE(u.username, ''),
	                 e.created_at
	          FROM warehouse_ledger_entries e
	          LEFT JOIN warehouses w ON w.id = e.warehouse_id
	          LEFT JOIN zayavkas z ON z.id = e.zayavka_id
	          LEFT JOIN users u ON u.id = e.created_by
	          LEFT JOIN trackings t ON t.id = e.tracking_id
	          LEFT JOIN warehouse_transfers wt ON wt.id = e.warehouse_transfer_id
	          WHERE e.voided_at IS NULL`
	args := make([]any, 0, 3)
	argIndex := 1
	if filter.AgentID > 0 {
		query += fmt.Sprintf(" AND COALESCE(t.agent_id, wt.agent_id, wt.declarant_agent_id) = $%d", argIndex)
		args = append(args, filter.AgentID)
		argIndex++
	}
	if strings.TrimSpace(filter.From) != "" {
		query += fmt.Sprintf(" AND e.created_at >= $%d::date", argIndex)
		args = append(args, strings.TrimSpace(filter.From))
		argIndex++
	}
	if strings.TrimSpace(filter.To) != "" {
		query += fmt.Sprintf(" AND e.created_at < ($%d::date + INTERVAL '1 day')", argIndex)
		args = append(args, strings.TrimSpace(filter.To))
		argIndex++
	}
	query += " ORDER BY e.created_at DESC, e.id DESC"
	rows, err := r.store.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]models.WarehouseLedgerEntry, 0)
	for rows.Next() {
		var item models.WarehouseLedgerEntry
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID, &item.WarehouseID, &item.WarehouseName, &item.EntryType, &item.Direction,
			&item.Currency, &item.AmountUSD, &item.UsdCnyRate, &item.AmountCNY,
			&item.TrackingID, &item.WarehouseTransferID,
			&item.ZayavkaID, &item.ZayavkaName,
			&item.Comment, &item.CreatedBy, &item.CreatedByUsername, &createdAt,
		); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) AgentLedgerReport(
	ctx context.Context,
	filter AgentLedgerFilter,
) (models.AgentLedgerReportResponse, error) {
	agents, err := r.ListAgents(ctx, "")
	if err != nil {
		return models.AgentLedgerReportResponse{}, err
	}

	query := `SELECT e.id,
	                 e.agent_id,
	                 COALESCE(a.name, ''),
	                 e.entry_type,
	                 e.direction,
	                 e.amount_usd,
	                 e.usd_cny_rate,
	                 e.amount_cny,
	                 COALESCE(we.warehouse_id, t.warehouse_id, 0),
	                 COALESCE(e.tracking_id, 0),
	                 COALESCE(e.warehouse_exception_id, 0),
	                 COALESCE(e.warehouse_transfer_id, 0),
	                 COALESCE(e.zayavka_id, 0),
	                 COALESCE(z.general_name, ''),
	                 COALESCE(e.comment, ''),
	                 COALESCE(e.created_by, 0),
	                 COALESCE(u.username, ''),
	                 e.created_at
	          FROM agent_ledger_entries e
	          LEFT JOIN agents a ON a.id = e.agent_id
	          LEFT JOIN warehouse_exceptions we ON we.id = e.warehouse_exception_id
	          LEFT JOIN trackings t ON t.id = e.tracking_id
	          LEFT JOIN zayavkas z ON z.id = e.zayavka_id
	          LEFT JOIN users u ON u.id = e.created_by
	          WHERE e.voided_at IS NULL`
	args := make([]any, 0, 3)
	argIndex := 1
	if filter.AgentID > 0 {
		query += fmt.Sprintf(" AND e.agent_id = $%d", argIndex)
		args = append(args, filter.AgentID)
		argIndex++
	}
	if strings.TrimSpace(filter.From) != "" {
		query += fmt.Sprintf(" AND e.created_at >= $%d::date", argIndex)
		args = append(args, strings.TrimSpace(filter.From))
		argIndex++
	}
	if strings.TrimSpace(filter.To) != "" {
		query += fmt.Sprintf(" AND e.created_at < ($%d::date + INTERVAL '1 day')", argIndex)
		args = append(args, strings.TrimSpace(filter.To))
		argIndex++
	}
	query += " ORDER BY e.created_at DESC, e.id DESC"

	rows, err := r.store.db.QueryContext(ctx, query, args...)
	if err != nil {
		return models.AgentLedgerReportResponse{}, err
	}
	defer rows.Close()

	response := models.AgentLedgerReportResponse{
		Agents:  agents,
		Entries: make([]models.AgentLedgerEntry, 0),
	}
	for rows.Next() {
		var item models.AgentLedgerEntry
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.AgentID,
			&item.AgentName,
			&item.EntryType,
			&item.Direction,
			&item.AmountUSD,
			&item.UsdCnyRate,
			&item.AmountCNY,
			&item.WarehouseID,
			&item.TrackingID,
			&item.WarehouseExceptionID,
			&item.WarehouseTransferID,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.Comment,
			&item.CreatedBy,
			&item.CreatedByUsername,
			&createdAt,
		); err != nil {
			return models.AgentLedgerReportResponse{}, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		response.Entries = append(response.Entries, item)
	}
	if err := rows.Err(); err != nil {
		return models.AgentLedgerReportResponse{}, err
	}
	response.Summary = summarizeAgentLedger(response.Entries)
	warehouseEntries, err := r.listWarehouseLedgerForAgentReport(ctx, filter)
	if err != nil {
		return models.AgentLedgerReportResponse{}, err
	}
	response.WarehouseEntries = warehouseEntries
	for _, item := range warehouseEntries {
		switch item.Direction {
		case models.WarehouseLedgerDirectionPlus:
			response.WarehouseSummary.TotalPlusUSD += item.AmountUSD
			response.WarehouseSummary.TotalPlusCNY += item.AmountCNY
		case models.WarehouseLedgerDirectionMinus:
			response.WarehouseSummary.TotalMinusUSD += item.AmountUSD
			response.WarehouseSummary.TotalMinusCNY += item.AmountCNY
		}
	}
	response.WarehouseSummary.BalanceUSD = response.WarehouseSummary.TotalPlusUSD - response.WarehouseSummary.TotalMinusUSD
	response.WarehouseSummary.BalanceCNY = response.WarehouseSummary.TotalPlusCNY - response.WarehouseSummary.TotalMinusCNY
	advances, err := r.listAgentAdvances(ctx)
	if err != nil {
		return models.AgentLedgerReportResponse{}, err
	}
	response.Summary.AdvanceUSD, response.Summary.AdvanceCNY = sumAgentAdvances(advances, filter.AgentID)
	return response, nil
}
