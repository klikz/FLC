package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

const cashVoidWindow = 2 * time.Minute

func (r *Repo) VoidCashMovement(ctx context.Context, id, voidedBy int64) (models.CashMovement, error) {
	if id <= 0 {
		return models.CashMovement{}, ErrCashMovementNotFound
	}
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.CashMovement{}, err
	}
	defer tx.Rollback()

	var parentID sql.NullInt64
	var voidedAt sql.NullTime
	var createdAt time.Time
	err = tx.QueryRowContext(ctx,
		`SELECT parent_movement_id, voided_at, created_at FROM cash_movements WHERE id = $1 FOR UPDATE`, id,
	).Scan(&parentID, &voidedAt, &createdAt)
	if errors.Is(err, sql.ErrNoRows) {
		return models.CashMovement{}, ErrCashMovementNotFound
	}
	if err != nil {
		return models.CashMovement{}, err
	}
	if voidedAt.Valid {
		return models.CashMovement{}, ErrCashMovementVoided
	}
	if time.Since(createdAt) > cashVoidWindow {
		return models.CashMovement{}, ErrCashMovementVoidExpired
	}

	rootID := id
	if parentID.Valid && parentID.Int64 > 0 {
		rootID = parentID.Int64
	}

	rows, err := tx.QueryContext(ctx,
		`SELECT id, COALESCE(agent_ledger_entry_id, 0), COALESCE(warehouse_ledger_entry_id, 0),
		        COALESCE(kind, ''), COALESCE(agent_id, 0)
		 FROM cash_movements
		 WHERE voided_at IS NULL AND (id = $1 OR parent_movement_id = $1)
		 FOR UPDATE`,
		rootID,
	)
	if err != nil {
		return models.CashMovement{}, err
	}
	type voidTarget struct {
		ID         int64
		LedgerID   int64
		WhLedgerID int64
		Kind       string
		AgentID    int64
	}
	targets := make([]voidTarget, 0)
	for rows.Next() {
		var item voidTarget
		if err := rows.Scan(&item.ID, &item.LedgerID, &item.WhLedgerID, &item.Kind, &item.AgentID); err != nil {
			rows.Close()
			return models.CashMovement{}, err
		}
		targets = append(targets, item)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return models.CashMovement{}, err
	}
	rows.Close()
	if len(targets) == 0 {
		targets = []voidTarget{{ID: id}}
	}

	var grantAgentID int64
	for _, item := range targets {
		if item.Kind == models.CashKindAgentAdvanceGrant {
			grantAgentID = item.AgentID
			break
		}
	}
	if grantAgentID > 0 {
		if err := lockAgentTx(ctx, tx, grantAgentID); err != nil && !errors.Is(err, ErrInvalidCashMovement) {
			return models.CashMovement{}, err
		}
	}

	for _, item := range targets {
		if _, err := tx.ExecContext(ctx,
			`UPDATE cash_movements SET voided_at = NOW(), voided_by = NULLIF($2, 0)
			 WHERE id = $1 AND voided_at IS NULL`,
			item.ID, voidedBy,
		); err != nil {
			return models.CashMovement{}, err
		}
		if item.LedgerID > 0 {
			if _, err := tx.ExecContext(ctx,
				`UPDATE agent_ledger_entries SET voided_at = NOW(), voided_by = NULLIF($2, 0)
				 WHERE id = $1 AND voided_at IS NULL`,
				item.LedgerID, voidedBy,
			); err != nil {
				return models.CashMovement{}, err
			}
		}
		if item.WhLedgerID > 0 {
			if _, err := tx.ExecContext(ctx,
				`UPDATE warehouse_ledger_entries SET voided_at = NOW(), voided_by = NULLIF($2, 0)
				 WHERE id = $1 AND voided_at IS NULL`,
				item.WhLedgerID, voidedBy,
			); err != nil {
				return models.CashMovement{}, err
			}
		}
	}
	// Avansdan to'lov qilingan bo'lsa, avansni bekor qilib bo'lmaydi (qoldiq manfiy bo'lib qoladi).
	if grantAgentID > 0 {
		usd, cny, err := agentAdvanceBalance(ctx, tx, grantAgentID)
		if err != nil {
			return models.CashMovement{}, err
		}
		if usd < -0.004 || cny < -0.004 {
			return models.CashMovement{}, ErrAgentAdvanceInUse
		}
	}
	if err := tx.Commit(); err != nil {
		return models.CashMovement{}, err
	}
	return r.getCashMovement(ctx, id)
}

func (r *Repo) ListCashMovements(ctx context.Context, filter CashMovementFilter) (models.CashMovementsResponse, error) {
	receivers, err := r.ListReceivers(ctx)
	if err != nil {
		return models.CashMovementsResponse{}, err
	}
	agents, err := r.ListAgents(ctx, "")
	if err != nil {
		return models.CashMovementsResponse{}, err
	}
	warehouses, err := r.ListWarehouses(ctx, "")
	if err != nil {
		return models.CashMovementsResponse{}, err
	}

	query := cashMovementSelectSQL() + ` WHERE 1 = 1`
	args := make([]any, 0, 8)
	argIndex := 1
	if !filter.IncludeVoided {
		query += " AND m.voided_at IS NULL"
	}
	if kind := strings.TrimSpace(filter.Kind); kind != "" {
		query += fmt.Sprintf(" AND m.kind = $%d", argIndex)
		args = append(args, kind)
		argIndex++
	}
	if len(filter.Kinds) > 0 {
		ph := make([]string, 0, len(filter.Kinds))
		for _, k := range filter.Kinds {
			ph = append(ph, fmt.Sprintf("$%d", argIndex))
			args = append(args, k)
			argIndex++
		}
		query += " AND m.kind IN (" + strings.Join(ph, ",") + ")"
	}
	if direction := strings.TrimSpace(filter.Direction); direction != "" {
		query += fmt.Sprintf(" AND m.direction = $%d", argIndex)
		args = append(args, direction)
		argIndex++
	}
	if filter.ReceiverID > 0 {
		query += fmt.Sprintf(" AND m.receiver_id = $%d", argIndex)
		args = append(args, filter.ReceiverID)
		argIndex++
	}
	if filter.AgentID > 0 {
		query += fmt.Sprintf(` AND (
			m.agent_id = $%d
			OR (
				m.tracking_id IS NOT NULL AND EXISTS (
					SELECT 1 FROM trackings t
					WHERE t.id = m.tracking_id AND t.agent_id = $%d
				)
			)
			OR (
				m.warehouse_transfer_id IS NOT NULL AND EXISTS (
					SELECT 1 FROM warehouse_transfers wt
					WHERE wt.id = m.warehouse_transfer_id AND COALESCE(wt.agent_id, wt.declarant_agent_id) = $%d
				)
			)
		)`, argIndex, argIndex, argIndex)
		args = append(args, filter.AgentID)
		argIndex++
	}
	if filter.WarehouseID > 0 {
		query += fmt.Sprintf(` AND (
			m.warehouse_id = $%d
			OR (
				m.tracking_id IS NOT NULL AND EXISTS (
					SELECT 1 FROM trackings t
					WHERE t.id = m.tracking_id AND t.warehouse_id = $%d
				)
			)
			OR (
				m.warehouse_transfer_id IS NOT NULL AND EXISTS (
					SELECT 1 FROM warehouse_transfers wt
					WHERE wt.id = m.warehouse_transfer_id AND COALESCE((SELECT le.warehouse_id FROM warehouse_ledger_entries le WHERE le.warehouse_transfer_id = wt.id AND le.entry_type = 'warehouse_transfer_charge' AND le.voided_at IS NULL ORDER BY le.id LIMIT 1), wt.from_warehouse_id) = $%d
				)
			)
		)`, argIndex, argIndex, argIndex)
		args = append(args, filter.WarehouseID)
		argIndex++
	}
	if strings.TrimSpace(filter.From) != "" {
		query += fmt.Sprintf(" AND m.created_at >= $%d::date", argIndex)
		args = append(args, strings.TrimSpace(filter.From))
		argIndex++
	}
	if strings.TrimSpace(filter.To) != "" {
		query += fmt.Sprintf(" AND m.created_at < ($%d::date + INTERVAL '1 day')", argIndex)
		args = append(args, strings.TrimSpace(filter.To))
		argIndex++
	}
	query += " ORDER BY m.created_at DESC, m.id DESC"

	rows, err := r.store.db.QueryContext(ctx, query, args...)
	if err != nil {
		return models.CashMovementsResponse{}, err
	}
	defer rows.Close()

	movements := make([]models.CashMovement, 0)
	for rows.Next() {
		item, err := scanCashMovement(rows)
		if err != nil {
			return models.CashMovementsResponse{}, err
		}
		movements = append(movements, item)
	}
	if err := rows.Err(); err != nil {
		return models.CashMovementsResponse{}, err
	}

	summary := summarizeCashMovements(movements)
	full, err := r.buildAdvanceSummary(ctx)
	if err != nil {
		return models.CashMovementsResponse{}, err
	}
	summary.TotalInUSD = full.TotalInUSD
	summary.TotalInCNY = full.TotalInCNY
	summary.TotalOutUSD = full.TotalOutUSD
	summary.TotalOutCNY = full.TotalOutCNY
	summary.BalanceUSD = full.BalanceUSD
	summary.BalanceCNY = full.BalanceCNY
	summary.AgentAdvanceTotalUSD = full.AgentAdvanceTotalUSD
	summary.AgentAdvanceTotalCNY = full.AgentAdvanceTotalCNY
	summary.ReceiverAdvanceTotalUSD = full.ReceiverAdvanceTotalUSD
	summary.ReceiverAdvanceTotalCNY = full.ReceiverAdvanceTotalCNY
	summary.AgentAdvances = full.AgentAdvances
	summary.ReceiverAdvances = full.ReceiverAdvances

	return models.CashMovementsResponse{
		Movements: movements, Summary: summary, Receivers: receivers, Agents: agents, Warehouses: warehouses,
	}, nil
}

func (r *Repo) CashMovementSummary(ctx context.Context, filter CashMovementFilter) (models.CashMovementSummary, error) {
	filter.IncludeVoided = false
	response, err := r.ListCashMovements(ctx, filter)
	if err != nil {
		return models.CashMovementSummary{}, err
	}
	return response.Summary, nil
}

func (r *Repo) buildAdvanceSummary(ctx context.Context) (models.CashMovementSummary, error) {
	summary := models.CashMovementSummary{
		AgentAdvances: make([]models.PartyAdvanceBalance, 0), ReceiverAdvances: make([]models.PartyAdvanceBalance, 0),
	}

	if err := r.store.db.QueryRowContext(ctx,
		`SELECT COALESCE(SUM(CASE WHEN kind IN ($1, $2, $3) THEN amount_usd ELSE 0 END), 0),
		        COALESCE(SUM(CASE WHEN kind IN ($1, $2, $3) THEN amount_cny ELSE 0 END), 0),
		        COALESCE(SUM(CASE WHEN kind IN ($4, $5, $6) THEN amount_usd ELSE 0 END), 0),
		        COALESCE(SUM(CASE WHEN kind IN ($4, $5, $6) THEN amount_cny ELSE 0 END), 0)
		 FROM cash_movements WHERE voided_at IS NULL`,
		models.CashKindReceiverIn, models.CashKindReceiverAdvanceIn, models.CashKindReceiverTrackingIn,
		models.CashKindAgentAdvanceGrant, models.CashKindAgentPaymentOut, models.CashKindWarehousePaymentOut,
	).Scan(&summary.TotalInUSD, &summary.TotalInCNY, &summary.TotalOutUSD, &summary.TotalOutCNY); err != nil {
		return summary, err
	}
	summary.TotalInUSD = roundMoney(summary.TotalInUSD)
	summary.TotalInCNY = roundMoney(summary.TotalInCNY)
	summary.TotalOutUSD = roundMoney(summary.TotalOutUSD)
	summary.TotalOutCNY = roundMoney(summary.TotalOutCNY)

	parties, err := r.listReceiverParties(ctx)
	if err != nil {
		return summary, err
	}
	for _, p := range parties {
		if p.AdvanceUSD <= 0.004 && p.AdvanceCNY <= 0.004 {
			continue
		}
		summary.ReceiverAdvances = append(summary.ReceiverAdvances, models.PartyAdvanceBalance{
			ID: p.ID, Name: p.Name, BalanceUSD: p.AdvanceUSD, BalanceCNY: p.AdvanceCNY,
		})
	}
	summary.AgentAdvances, err = r.listAgentAdvances(ctx)
	if err != nil {
		return summary, err
	}
	summary.AgentAdvanceTotalUSD, summary.AgentAdvanceTotalCNY = sumAgentAdvances(summary.AgentAdvances, 0)
	summary.BalanceUSD, summary.BalanceCNY = cashRegisterFromReceiverAdvances(summary.ReceiverAdvances)
	summary.ReceiverAdvanceTotalUSD = summary.BalanceUSD
	summary.ReceiverAdvanceTotalCNY = summary.BalanceCNY
	return summary, nil
}

func sumPayableUnpaidTotals(items []models.CashPayableItem) (usd, cny float64) {
	for _, item := range items {
		usd += item.RemainingUSD
		cny += item.RemainingCNY
	}
	return roundMoney(usd), roundMoney(cny)
}

// sumAgentPayableUnpaidTotals: chiqim jami = agent qoldig'i (musbat).
func sumAgentPayableUnpaidTotals(items []models.CashPayableItem) (usd, cny float64) {
	for _, item := range items {
		if item.AgentRemainingUSD > 0.004 {
			usd += item.AgentRemainingUSD
		}
		if item.AgentRemainingCNY > 0.004 {
			cny += item.AgentRemainingCNY
		}
	}
	return roundMoney(usd), roundMoney(cny)
}

// cashPayableItemOpen: To'lanmagan jadvalida faqat musbat mijoz yoki agent qarz.
func cashPayableItemOpen(remainingUSD, agentRemainingUSD, remainingCNY, agentRemainingCNY float64) bool {
	return remainingUSD > 0.004 || agentRemainingUSD > 0.004 ||
		remainingCNY > 0.004 || agentRemainingCNY > 0.004
}

// cashRegisterFromReceiverAdvances: kassa = faqat musbat mijoz floatlari yig'indisi.
func cashRegisterFromReceiverAdvances(advances []models.PartyAdvanceBalance) (usd, cny float64) {
	for _, item := range advances {
		if item.BalanceUSD > 0 {
			usd += item.BalanceUSD
		}
		if item.BalanceCNY > 0 {
			cny += item.BalanceCNY
		}
	}
	return roundMoney(usd), roundMoney(cny)
}

func (r *Repo) ListCashPayableItems(ctx context.Context, agentID int64) (models.CashPayableResponse, error) {
	query := `
		SELECT kind, id, label, charged_usd, paid_usd, remaining_usd,
		       charged_cny, paid_cny, remaining_cny,
		       agent_remaining_usd, agent_remaining_cny,
		       zayavka_id, zayavka_name, agent_id, agent_name
		FROM (
			SELECT 'tracking'::text AS kind, t.id AS id,
			       COALESCE(NULLIF(btrim(t.car_number), ''), 'Tracking #' || t.id::text) AS label,
			       e.amount_usd AS charged_usd, COALESCE(ap.paid_usd, 0) AS paid_usd,
			       round((e.amount_usd - COALESCE(ap.paid_usd, 0))::numeric, 2)::float8 AS remaining_usd,
			       e.amount_cny AS charged_cny, COALESCE(ap.paid_cny, 0) AS paid_cny,
			       round((e.amount_cny - COALESCE(ap.paid_cny, 0))::numeric, 2)::float8 AS remaining_cny,
			       round((e.amount_usd - COALESCE(ap.paid_usd, 0))::numeric, 2)::float8 AS agent_remaining_usd,
			       round((e.amount_cny - COALESCE(ap.paid_cny, 0))::numeric, 2)::float8 AS agent_remaining_cny,
			       COALESCE(e.zayavka_id, t.zayavka_id, 0) AS zayavka_id,
			       COALESCE(z.general_name, '') AS zayavka_name,
			       e.agent_id AS agent_id, COALESCE(ag.name, '') AS agent_name,
			       e.created_at AS sort_at
			FROM agent_ledger_entries e
			JOIN trackings t ON t.id = e.tracking_id
			JOIN agents ag ON ag.id = e.agent_id
			LEFT JOIN zayavkas z ON z.id = COALESCE(e.zayavka_id, t.zayavka_id)
			LEFT JOIN (
				SELECT tracking_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
				FROM agent_ledger_entries
				WHERE voided_at IS NULL AND tracking_id IS NOT NULL
				  AND entry_type = 'agent_payment' AND direction = 'minus'
				GROUP BY tracking_id
			) ap ON ap.tracking_id = e.tracking_id
			WHERE ($1::bigint = 0 OR e.agent_id = $1) AND e.entry_type = 'tracking_charge'
			  AND e.voided_at IS NULL AND e.tracking_id IS NOT NULL
			UNION ALL
			SELECT 'transfer'::text AS kind, wt.id AS id,
			       COALESCE(NULLIF(btrim(wt.car_number), ''), 'Transfer #' || wt.id::text) AS label,
			       e.amount_usd, COALESCE(ap.paid_usd, 0),
			       round((e.amount_usd - COALESCE(ap.paid_usd, 0))::numeric, 2)::float8,
			       e.amount_cny, COALESCE(ap.paid_cny, 0),
			       round((e.amount_cny - COALESCE(ap.paid_cny, 0))::numeric, 2)::float8,
			       round((e.amount_usd - COALESCE(ap.paid_usd, 0))::numeric, 2)::float8,
			       round((e.amount_cny - COALESCE(ap.paid_cny, 0))::numeric, 2)::float8,
			       COALESCE(e.zayavka_id, 0), COALESCE(z.general_name, ''),
			       e.agent_id, COALESCE(ag.name, ''), e.created_at
			FROM agent_ledger_entries e
			JOIN warehouse_transfers wt ON wt.id = e.warehouse_transfer_id
			JOIN agents ag ON ag.id = e.agent_id
			LEFT JOIN zayavkas z ON z.id = e.zayavka_id
			LEFT JOIN (
				SELECT warehouse_transfer_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
				FROM agent_ledger_entries
				WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL
				  AND entry_type = 'agent_payment' AND direction = 'minus'
				GROUP BY warehouse_transfer_id
			) ap ON ap.warehouse_transfer_id = e.warehouse_transfer_id
			WHERE ($1::bigint = 0 OR e.agent_id = $1) AND e.entry_type = 'transfer_charge'
			  AND e.voided_at IS NULL AND e.warehouse_transfer_id IS NOT NULL
		) items
		WHERE remaining_usd > 0.004 OR agent_remaining_usd > 0.004
		   OR remaining_cny > 0.004 OR agent_remaining_cny > 0.004
		ORDER BY sort_at DESC, kind, id DESC`
	rows, err := r.store.db.QueryContext(ctx, query, agentID)
	if err != nil {
		return models.CashPayableResponse{}, err
	}
	defer rows.Close()
	items := make([]models.CashPayableItem, 0)
	for rows.Next() {
		var item models.CashPayableItem
		if err := rows.Scan(
			&item.Kind, &item.ID, &item.Label, &item.ChargedUSD, &item.PaidUSD, &item.RemainingUSD,
			&item.ChargedCNY, &item.PaidCNY, &item.RemainingCNY,
			&item.AgentRemainingUSD, &item.AgentRemainingCNY,
			&item.ZayavkaID, &item.ZayavkaName,
			&item.AgentID, &item.AgentName,
		); err != nil {
			return models.CashPayableResponse{}, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return models.CashPayableResponse{}, err
	}
	unpaidUSD, unpaidCNY := sumAgentPayableUnpaidTotals(items)
	clients, err := r.listPayableClients(ctx, models.CashSettleSideAgent)
	if err != nil {
		return models.CashPayableResponse{}, err
	}
	attachPayableClients(items, clients)
	return models.CashPayableResponse{
		Items: items, UnpaidTotalUSD: unpaidUSD, UnpaidTotalCNY: unpaidCNY,
	}, nil
}

func (r *Repo) ListCashWarehousePayableItems(ctx context.Context, warehouseID int64) (models.CashPayableResponse, error) {
	query := `
		SELECT kind, id, label, charged_usd, paid_usd, remaining_usd,
		       charged_cny, paid_cny, remaining_cny,
		       warehouse_remaining_usd, warehouse_remaining_cny,
		       zayavka_id, zayavka_name, warehouse_id, warehouse_name
		FROM (
			SELECT 'tracking'::text AS kind, t.id AS id,
			       COALESCE(NULLIF(btrim(t.car_number), ''), 'Tracking #' || t.id::text) AS label,
			       e.amount_usd AS charged_usd, COALESCE(cp.paid_usd, 0) AS paid_usd,
			       round((e.amount_usd - COALESCE(cp.paid_usd, 0))::numeric, 2)::float8 AS remaining_usd,
			       e.amount_cny AS charged_cny, COALESCE(cp.paid_cny, 0) AS paid_cny,
			       round((e.amount_cny - COALESCE(cp.paid_cny, 0))::numeric, 2)::float8 AS remaining_cny,
			       round((e.amount_usd - COALESCE(wp.paid_usd, 0))::numeric, 2)::float8 AS warehouse_remaining_usd,
			       round((e.amount_cny - COALESCE(wp.paid_cny, 0))::numeric, 2)::float8 AS warehouse_remaining_cny,
			       COALESCE(e.zayavka_id, t.zayavka_id, 0) AS zayavka_id,
			       COALESCE(z.general_name, '') AS zayavka_name,
			       e.warehouse_id AS warehouse_id, COALESCE(w.name, '') AS warehouse_name,
			       e.created_at AS sort_at
			FROM warehouse_ledger_entries e
			JOIN trackings t ON t.id = e.tracking_id
			JOIN warehouses w ON w.id = e.warehouse_id
			LEFT JOIN zayavkas z ON z.id = COALESCE(e.zayavka_id, t.zayavka_id)
			LEFT JOIN (
				SELECT tracking_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
				FROM cash_movements
				WHERE voided_at IS NULL AND tracking_id IS NOT NULL
				  AND kind IN ('receiver_tracking_in', 'receiver_advance_apply', 'receiver_cross_settle')
				GROUP BY tracking_id
			) cp ON cp.tracking_id = e.tracking_id
			LEFT JOIN (
				SELECT tracking_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
				FROM warehouse_ledger_entries
				WHERE voided_at IS NULL AND tracking_id IS NOT NULL
				  AND entry_type = 'warehouse_payment' AND direction = 'minus'
				GROUP BY tracking_id
			) wp ON wp.tracking_id = e.tracking_id
			WHERE ($1::bigint = 0 OR e.warehouse_id = $1)
			  AND e.entry_type IN ('warehouse_tracking_charge', 'warehouse_extra_charge')
			  AND e.voided_at IS NULL AND e.tracking_id IS NOT NULL
			UNION ALL
			SELECT 'transfer'::text AS kind, wt.id AS id,
			       COALESCE(NULLIF(btrim(wt.car_number), ''), 'Transfer #' || wt.id::text) AS label,
			       e.amount_usd, COALESCE(cp.paid_usd, 0),
			       round((e.amount_usd - COALESCE(cp.paid_usd, 0))::numeric, 2)::float8,
			       e.amount_cny, COALESCE(cp.paid_cny, 0),
			       round((e.amount_cny - COALESCE(cp.paid_cny, 0))::numeric, 2)::float8,
			       round((e.amount_usd - COALESCE(wp.paid_usd, 0))::numeric, 2)::float8,
			       round((e.amount_cny - COALESCE(wp.paid_cny, 0))::numeric, 2)::float8,
			       COALESCE(e.zayavka_id, 0), COALESCE(z.general_name, ''),
			       e.warehouse_id, COALESCE(w.name, ''), e.created_at
			FROM warehouse_ledger_entries e
			JOIN warehouse_transfers wt ON wt.id = e.warehouse_transfer_id
			JOIN warehouses w ON w.id = e.warehouse_id
			LEFT JOIN zayavkas z ON z.id = e.zayavka_id
			LEFT JOIN (
				SELECT warehouse_transfer_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
				FROM cash_movements
				WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL
				  AND kind IN ('receiver_tracking_in', 'receiver_advance_apply', 'receiver_cross_settle')
				GROUP BY warehouse_transfer_id
			) cp ON cp.warehouse_transfer_id = e.warehouse_transfer_id
			LEFT JOIN (
				SELECT warehouse_transfer_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
				FROM warehouse_ledger_entries
				WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL
				  AND entry_type = 'warehouse_payment' AND direction = 'minus'
				GROUP BY warehouse_transfer_id
			) wp ON wp.warehouse_transfer_id = e.warehouse_transfer_id
			WHERE ($1::bigint = 0 OR e.warehouse_id = $1)
			  AND e.entry_type IN ('warehouse_transfer_charge', 'warehouse_extra_charge')
			  AND e.voided_at IS NULL AND e.warehouse_transfer_id IS NOT NULL
		) items
		WHERE remaining_usd > 0.004 OR warehouse_remaining_usd > 0.004
		   OR remaining_cny > 0.004 OR warehouse_remaining_cny > 0.004
		ORDER BY sort_at DESC, kind, id DESC`
	rows, err := r.store.db.QueryContext(ctx, query, warehouseID)
	if err != nil {
		return models.CashPayableResponse{}, err
	}
	defer rows.Close()
	items := make([]models.CashPayableItem, 0)
	for rows.Next() {
		var item models.CashPayableItem
		if err := rows.Scan(
			&item.Kind, &item.ID, &item.Label, &item.ChargedUSD, &item.PaidUSD, &item.RemainingUSD,
			&item.ChargedCNY, &item.PaidCNY, &item.RemainingCNY,
			&item.WarehouseRemainingUSD, &item.WarehouseRemainingCNY,
			&item.ZayavkaID, &item.ZayavkaName,
			&item.WarehouseID, &item.WarehouseName,
		); err != nil {
			return models.CashPayableResponse{}, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return models.CashPayableResponse{}, err
	}
	unpaidUSD, unpaidCNY := sumPayableUnpaidTotals(items)
	clients, err := r.listPayableClients(ctx, models.CashSettleSideWarehouse)
	if err != nil {
		return models.CashPayableResponse{}, err
	}
	attachPayableClients(items, clients)
	return models.CashPayableResponse{
		Items: items, UnpaidTotalUSD: unpaidUSD, UnpaidTotalCNY: unpaidCNY,
	}, nil
}

func (r *Repo) ListCashReceiverUnpaidItems(ctx context.Context, receiverID int64) (models.CashPayableResponse, error) {
	query := `
		WITH cargo AS (
			SELECT 'tracking'::text AS kind, tci.tracking_id AS source_id,
			       rz.receiver_id, MIN(c.zayavka_id) AS zayavka_id,
			       SUM(COALESCE(tci.amount_usd, 0)) AS charged_usd,
			       SUM(COALESCE(tci.amount_cny, 0)) AS charged_cny
			FROM tracking_cargo_items tci
			JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			JOIN zayavkas rz ON rz.id = c.zayavka_id
			WHERE rz.receiver_id IS NOT NULL
			GROUP BY tci.tracking_id, rz.receiver_id
			UNION ALL
			SELECT 'transfer', tl.transfer_id, rz.receiver_id, MIN(tl.zayavka_id),
			       SUM(COALESCE(tl.amount_usd, 0)), SUM(COALESCE(tl.amount_cny, 0))
			FROM warehouse_transfer_lines tl
			JOIN zayavkas rz ON rz.id = tl.zayavka_id
			WHERE rz.receiver_id IS NOT NULL
			GROUP BY tl.transfer_id, rz.receiver_id
		),
		paid AS (
			SELECT 'tracking'::text AS kind, tracking_id AS source_id, receiver_id,
			       SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM cash_movements
			WHERE voided_at IS NULL AND tracking_id IS NOT NULL AND receiver_id IS NOT NULL
			  AND kind IN ('receiver_tracking_in', 'receiver_advance_apply', 'receiver_cross_settle')
			GROUP BY tracking_id, receiver_id
			UNION ALL
			SELECT 'transfer', warehouse_transfer_id, receiver_id,
			       SUM(amount_usd), SUM(amount_cny)
			FROM cash_movements
			WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL AND receiver_id IS NOT NULL
			  AND kind IN ('receiver_tracking_in', 'receiver_advance_apply', 'receiver_cross_settle')
			GROUP BY warehouse_transfer_id, receiver_id
		)
		SELECT kind, id, label, charged_usd, paid_usd, remaining_usd,
		       charged_cny, paid_cny, remaining_cny, zayavka_id, zayavka_name,
		       receiver_id, receiver_name
		FROM (
			SELECT c.kind,
			       src.id,
			       src.label,
			       c.charged_usd,
			       COALESCE(p.paid_usd, 0) AS paid_usd,
			       round(GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0)::numeric, 2)::float8 AS remaining_usd,
			       c.charged_cny,
			       COALESCE(p.paid_cny, 0) AS paid_cny,
			       round(GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0)::numeric, 2)::float8 AS remaining_cny,
			       c.zayavka_id,
			       COALESCE(z.general_name, '') AS zayavka_name,
			       c.receiver_id,
			       COALESCE(recv.name, '') AS receiver_name,
			       src.sort_at
			FROM cargo c
			JOIN (
				SELECT 'tracking'::text AS kind, t.id, t.created_at AS sort_at,
				       COALESCE(NULLIF(btrim(t.car_number), ''), 'Tracking #' || t.id::text) AS label
				FROM trackings t
				UNION ALL
				SELECT 'transfer', wt.id, wt.created_at,
				       COALESCE(NULLIF(btrim(wt.car_number), ''), 'Transfer #' || wt.id::text)
				FROM warehouse_transfers wt
			) src ON src.kind = c.kind AND src.id = c.source_id
			JOIN receivers recv ON recv.id = c.receiver_id
			LEFT JOIN paid p ON p.kind = c.kind AND p.source_id = c.source_id AND p.receiver_id = c.receiver_id
			LEFT JOIN zayavkas z ON z.id = c.zayavka_id
			WHERE ($1::bigint = 0 OR c.receiver_id = $1)
		) items
		ORDER BY sort_at DESC, id DESC, receiver_id`
	rows, err := r.store.db.QueryContext(ctx, query, receiverID)
	if err != nil {
		return models.CashPayableResponse{}, err
	}
	defer rows.Close()
	items := make([]models.CashPayableItem, 0)
	for rows.Next() {
		var item models.CashPayableItem
		if err := rows.Scan(
			&item.Kind, &item.ID, &item.Label, &item.ChargedUSD, &item.PaidUSD, &item.RemainingUSD,
			&item.ChargedCNY, &item.PaidCNY, &item.RemainingCNY, &item.ZayavkaID, &item.ZayavkaName,
			&item.ReceiverID, &item.ReceiverName,
		); err != nil {
			return models.CashPayableResponse{}, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return models.CashPayableResponse{}, err
	}
	resp := models.CashPayableResponse{Items: items}
	parties, err := r.listReceiverParties(ctx)
	if err != nil {
		return models.CashPayableResponse{}, err
	}
	if err := r.attachWarehouseRemainingToPayableItems(ctx, resp.Items); err != nil {
		return models.CashPayableResponse{}, err
	}
	if err := r.attachAgentRemainingToPayableItems(ctx, resp.Items); err != nil {
		return models.CashPayableResponse{}, err
	}
	if err := r.attachReceiverSideOwed(ctx, resp.Items); err != nil {
		return models.CashPayableResponse{}, err
	}
	// Ochiq pozitsiya: mijoz ulushidan agent yoki omborga hali to'lanmagan qismi bor.
	open := make([]models.CashPayableItem, 0, len(resp.Items))
	for _, item := range resp.Items {
		if item.ReceiverAgentOwedUSD > 0.004 || item.ReceiverAgentOwedCNY > 0.004 ||
			item.ReceiverWarehouseOwedUSD > 0.004 || item.ReceiverWarehouseOwedCNY > 0.004 {
			open = append(open, item)
		}
	}
	resp.Items = open
	if receiverID > 0 {
		for _, party := range parties {
			if party.ID == receiverID {
				applyReceiverPartyToResponse(&resp, party)
				resp.UnpaidTotalUSD, resp.UnpaidTotalCNY = party.UnpaidUSD, party.UnpaidCNY
				break
			}
		}
		return resp, nil
	}
	resp.Parties = parties
	applyReceiverPartyToResponse(&resp, sumReceiverParties(parties))
	resp.UnpaidTotalUSD = roundMoney(resp.UnpaidAgentUSD + resp.UnpaidWarehouseUSD)
	resp.UnpaidTotalCNY = roundMoney(resp.UnpaidAgentCNY + resp.UnpaidWarehouseCNY)
	return resp, nil
}

// sumReceiverParties: barcha mijozlar bo'yicha jami (oldindan va qarz alohida yig'iladi, o'zaro yopilmaydi).
func sumReceiverParties(parties []models.CashReceiverParty) models.CashReceiverParty {
	var t models.CashReceiverParty
	for _, p := range parties {
		t.DepositedUSD += p.DepositedUSD
		t.DepositedCNY += p.DepositedCNY
		t.SpentUSD += p.SpentUSD
		t.SpentCNY += p.SpentCNY
		t.AdvanceUSD += p.AdvanceUSD
		t.AdvanceCNY += p.AdvanceCNY
		t.DebtUSD += p.DebtUSD
		t.DebtCNY += p.DebtCNY
		t.BalanceUSD += p.BalanceUSD
		t.BalanceCNY += p.BalanceCNY
		t.UnpaidAgentUSD += p.UnpaidAgentUSD
		t.UnpaidAgentCNY += p.UnpaidAgentCNY
		t.UnpaidWarehouseUSD += p.UnpaidWarehouseUSD
		t.UnpaidWarehouseCNY += p.UnpaidWarehouseCNY
		t.FinalUSD += p.FinalUSD
		t.FinalCNY += p.FinalCNY
	}
	for _, v := range []*float64{
		&t.DepositedUSD, &t.DepositedCNY, &t.SpentUSD, &t.SpentCNY, &t.AdvanceUSD, &t.AdvanceCNY,
		&t.DebtUSD, &t.DebtCNY, &t.BalanceUSD, &t.BalanceCNY, &t.UnpaidAgentUSD, &t.UnpaidAgentCNY,
		&t.UnpaidWarehouseUSD, &t.UnpaidWarehouseCNY, &t.FinalUSD, &t.FinalCNY,
	} {
		*v = roundMoney(*v)
	}
	return t
}

// attachReceiverSideOwed: har qatorga mijozning agent va ombor ulushidagi qoldig'i (mijoz nomidan to'lov limiti).
func (r *Repo) attachReceiverSideOwed(ctx context.Context, items []models.CashPayableItem) error {
	if len(items) == 0 {
		return nil
	}
	agentClients, err := r.listPayableClients(ctx, models.CashSettleSideAgent)
	if err != nil {
		return err
	}
	warehouseClients, err := r.listPayableClients(ctx, models.CashSettleSideWarehouse)
	if err != nil {
		return err
	}
	find := func(clients map[string][]models.CashPayableClient, item models.CashPayableItem) (float64, float64) {
		for _, c := range clients[payableClientKey(item.Kind, item.ID)] {
			if c.ReceiverID == item.ReceiverID {
				return c.RemainingUSD, c.RemainingCNY
			}
		}
		return 0, 0
	}
	for i := range items {
		items[i].ReceiverAgentOwedUSD, items[i].ReceiverAgentOwedCNY = find(agentClients, items[i])
		items[i].ReceiverWarehouseOwedUSD, items[i].ReceiverWarehouseOwedCNY = find(warehouseClients, items[i])
	}
	return nil
}

func (r *Repo) attachWarehouseRemainingToPayableItems(ctx context.Context, items []models.CashPayableItem) error {
	if len(items) == 0 {
		return nil
	}
	whPayables, err := r.ListCashWarehousePayableItems(ctx, 0)
	if err != nil {
		return err
	}
	byKey := make(map[string]models.CashPayableItem, len(whPayables.Items))
	for _, item := range whPayables.Items {
		byKey[payableClientKey(item.Kind, item.ID)] = item
	}
	for i := range items {
		if wh, ok := byKey[payableClientKey(items[i].Kind, items[i].ID)]; ok {
			items[i].WarehouseID = wh.WarehouseID
			items[i].WarehouseName = wh.WarehouseName
			items[i].WarehouseRemainingUSD = wh.WarehouseRemainingUSD
			items[i].WarehouseRemainingCNY = wh.WarehouseRemainingCNY
			if items[i].ChargedUSD == 0 && wh.ChargedUSD > 0 {
				items[i].ChargedUSD = wh.ChargedUSD
			}
			if items[i].ChargedCNY == 0 && wh.ChargedCNY > 0 {
				items[i].ChargedCNY = wh.ChargedCNY
			}
		}
	}
	return nil
}

func (r *Repo) attachAgentRemainingToPayableItems(ctx context.Context, items []models.CashPayableItem) error {
	if len(items) == 0 {
		return nil
	}
	agentPayables, err := r.ListCashPayableItems(ctx, 0)
	if err != nil {
		return err
	}
	byKey := make(map[string]models.CashPayableItem, len(agentPayables.Items))
	for _, item := range agentPayables.Items {
		byKey[payableClientKey(item.Kind, item.ID)] = item
	}
	for i := range items {
		if ag, ok := byKey[payableClientKey(items[i].Kind, items[i].ID)]; ok {
			items[i].AgentID = ag.AgentID
			items[i].AgentName = ag.AgentName
			items[i].AgentRemainingUSD = ag.AgentRemainingUSD
			items[i].AgentRemainingCNY = ag.AgentRemainingCNY
		}
	}
	return nil
}

func (r *Repo) getCashMovement(ctx context.Context, id int64) (models.CashMovement, error) {
	row := r.store.db.QueryRowContext(ctx, cashMovementSelectSQL()+` WHERE m.id = $1`, id)
	item, err := scanCashMovement(row)
	if errors.Is(err, sql.ErrNoRows) {
		return models.CashMovement{}, ErrCashMovementNotFound
	}
	return item, err
}

func cashMovementSelectSQL() string {
	return `SELECT m.id, COALESCE(m.kind, ''), m.direction, COALESCE(m.currency, 'USD'),
	               m.amount_usd, m.usd_cny_rate, m.amount_cny,
	               COALESCE(m.receiver_id, 0), COALESCE(recv.name, ''),
	               COALESCE(m.agent_id, 0), COALESCE(a.name, ''),
	               COALESCE(m.warehouse_id, 0), COALESCE(w.name, ''),
	               COALESCE(m.zayavka_id, 0), COALESCE(z.general_name, ''),
	               COALESCE(m.tracking_id, 0), COALESCE(m.warehouse_transfer_id, 0),
	               COALESCE(m.agent_ledger_entry_id, 0), COALESCE(m.warehouse_ledger_entry_id, 0),
	               COALESCE(m.parent_movement_id, 0), COALESCE(pm.kind, ''), COALESCE(pa.name, ''),
	               CASE WHEN m.kind = 'agent_advance_apply' THEN COALESCE((
	                   SELECT string_agg(DISTINCT cr.name, ', ')
	                   FROM cash_movements c
	                   JOIN receivers cr ON cr.id = c.receiver_id
	                   WHERE c.parent_movement_id = COALESCE(m.parent_movement_id, m.id)
	               ), '') ELSE '' END,
	               COALESCE(m.settle_side, ''),
	               COALESCE(m.comment, ''), COALESCE(m.created_by, 0), COALESCE(cu.username, ''),
	               m.created_at, m.voided_at, COALESCE(m.voided_by, 0), COALESCE(vu.username, '')
	        FROM cash_movements m
	        LEFT JOIN cash_movements pm ON pm.id = m.parent_movement_id
	        LEFT JOIN agents pa ON pa.id = pm.agent_id
	        LEFT JOIN receivers recv ON recv.id = m.receiver_id
	        LEFT JOIN agents a ON a.id = m.agent_id
	        LEFT JOIN warehouses w ON w.id = m.warehouse_id
	        LEFT JOIN zayavkas z ON z.id = m.zayavka_id
	        LEFT JOIN users cu ON cu.id = m.created_by
	        LEFT JOIN users vu ON vu.id = m.voided_by`
}

type cashMovementScanner interface {
	Scan(dest ...any) error
}

func scanCashMovement(row cashMovementScanner) (models.CashMovement, error) {
	var item models.CashMovement
	var createdAt time.Time
	var voidedAt sql.NullTime
	if err := row.Scan(
		&item.ID, &item.Kind, &item.Direction, &item.Currency,
		&item.AmountUSD, &item.UsdCnyRate, &item.AmountCNY,
		&item.ReceiverID, &item.ReceiverName, &item.AgentID, &item.AgentName,
		&item.WarehouseID, &item.WarehouseName,
		&item.ZayavkaID, &item.ZayavkaName, &item.TrackingID, &item.WarehouseTransferID,
		&item.AgentLedgerEntryID, &item.WarehouseLedgerEntryID, &item.ParentMovementID, &item.ParentKind, &item.ParentAgentName, &item.SettledReceivers,
		&item.SettleSide, &item.Comment,
		&item.CreatedBy, &item.CreatedByUsername, &createdAt, &voidedAt,
		&item.VoidedBy, &item.VoidedByUsername,
	); err != nil {
		return models.CashMovement{}, err
	}
	item.CreatedAt = createdAt.Format(time.RFC3339)
	if voidedAt.Valid {
		item.VoidedAt = voidedAt.Time.Format(time.RFC3339)
		item.IsVoided = true
	}
	return item, nil
}
