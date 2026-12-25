package store

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

func (r *Repo) GetCashPayableDetail(
	ctx context.Context, kind string, id, agentID int64,
) (models.CashPayableDetailResponse, error) {
	kind = strings.TrimSpace(kind)
	if id <= 0 || (kind != "tracking" && kind != "transfer") {
		return models.CashPayableDetailResponse{}, ErrInvalidCashMovement
	}

	var (
		resp      models.CashPayableDetailResponse
		err       error
		itemAgent int64
	)
	if kind == "tracking" {
		resp, itemAgent, err = r.getTrackingPayableDetail(ctx, id)
	} else {
		resp, itemAgent, err = r.getTransferPayableDetail(ctx, id)
	}
	if err != nil {
		return models.CashPayableDetailResponse{}, err
	}
	if agentID > 0 && itemAgent > 0 && agentID != itemAgent {
		return models.CashPayableDetailResponse{}, ErrInvalidCashMovement
	}
	resp.Item.Kind = kind
	resp.Item.ID = id
	resp.AgentID = itemAgent
	if itemAgent > 0 {
		resp.AgentAdvanceUSD, resp.AgentAdvanceCNY, err = agentAdvanceBalance(ctx, r.store.db, itemAgent)
		if err != nil {
			return models.CashPayableDetailResponse{}, err
		}
	}

	clients, err := r.listPayableClients(ctx, models.CashSettleSideAgent)
	if err != nil {
		return models.CashPayableDetailResponse{}, err
	}
	list := clients[payableClientKey(kind, id)]
	if list == nil {
		list = make([]models.CashPayableClient, 0)
	}
	resp.Item.Clients = list

	whItems := []models.CashPayableItem{resp.Item}
	if err := r.attachWarehouseRemainingToPayableItems(ctx, whItems); err != nil {
		return models.CashPayableDetailResponse{}, err
	}
	resp.Item = whItems[0]

	movements, err := r.listCashMovementsForSource(ctx, kind, id)
	if err != nil {
		return models.CashPayableDetailResponse{}, err
	}
	resp.Movements = movements

	ledger, err := r.listAgentLedgerForSource(ctx, kind, id)
	if err != nil {
		return models.CashPayableDetailResponse{}, err
	}
	resp.LedgerEntries = ledger
	if resp.Zayavkas == nil {
		resp.Zayavkas = make([]models.CashPayableZayavka, 0)
	}
	return resp, nil
}

func (r *Repo) GetCashWarehousePayableDetail(
	ctx context.Context, kind string, id, warehouseID int64,
) (models.CashPayableDetailResponse, error) {
	kind = strings.TrimSpace(kind)
	if id <= 0 || (kind != "tracking" && kind != "transfer") {
		return models.CashPayableDetailResponse{}, ErrInvalidCashMovement
	}

	var (
		resp          models.CashPayableDetailResponse
		err           error
		itemWarehouse int64
	)
	if kind == "tracking" {
		resp, itemWarehouse, err = r.getTrackingWarehousePayableDetail(ctx, id)
	} else {
		resp, itemWarehouse, err = r.getTransferWarehousePayableDetail(ctx, id)
	}
	if err != nil {
		return models.CashPayableDetailResponse{}, err
	}
	if warehouseID > 0 && itemWarehouse > 0 && warehouseID != itemWarehouse {
		return models.CashPayableDetailResponse{}, ErrInvalidCashMovement
	}
	resp.Item.Kind = kind
	resp.Item.ID = id
	resp.WarehouseID = itemWarehouse
	resp.Item.WarehouseID = itemWarehouse

	clients, err := r.listPayableClients(ctx, models.CashSettleSideWarehouse)
	if err != nil {
		return models.CashPayableDetailResponse{}, err
	}
	list := clients[payableClientKey(kind, id)]
	if list == nil {
		list = make([]models.CashPayableClient, 0)
	}
	resp.Item.Clients = list

	movements, err := r.listCashMovementsForSource(ctx, kind, id)
	if err != nil {
		return models.CashPayableDetailResponse{}, err
	}
	resp.Movements = movements

	ledger, err := r.listWarehouseLedgerForSource(ctx, kind, id)
	if err != nil {
		return models.CashPayableDetailResponse{}, err
	}
	resp.WarehouseLedgerEntries = ledger
	if resp.Zayavkas == nil {
		resp.Zayavkas = make([]models.CashPayableZayavka, 0)
	}
	if resp.LedgerEntries == nil {
		resp.LedgerEntries = make([]models.AgentLedgerEntry, 0)
	}
	return resp, nil
}

func (r *Repo) getTrackingWarehousePayableDetail(
	ctx context.Context, trackingID int64,
) (models.CashPayableDetailResponse, int64, error) {
	var (
		resp          models.CashPayableDetailResponse
		warehouseID   int64
		warehouseName string
		carNumber     string
		label         string
		paidUSD       float64
		paidCNY       float64
	)
	err := r.store.db.QueryRowContext(ctx,
		`SELECT COALESCE(t.warehouse_id, 0), COALESCE(w.name, ''),
		        COALESCE(t.car_number, ''),
		        COALESCE(NULLIF(btrim(t.car_number), ''), 'Tracking #' || t.id::text),
		        COALESCE(e.amount_usd, 0), COALESCE(e.amount_cny, 0),
		        COALESCE(wp.paid_usd, 0), COALESCE(wp.paid_cny, 0),
		        COALESCE(t.zayavka_id, 0), COALESCE(z.general_name, '')
		 FROM trackings t
		 LEFT JOIN warehouses w ON w.id = t.warehouse_id
		 LEFT JOIN zayavkas z ON z.id = t.zayavka_id
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS amount_usd, SUM(amount_cny) AS amount_cny
			FROM warehouse_ledger_entries
			WHERE entry_type IN ('warehouse_tracking_charge', 'warehouse_extra_charge')
			  AND voided_at IS NULL AND tracking_id IS NOT NULL
			GROUP BY tracking_id
		 ) e ON e.tracking_id = t.id
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM warehouse_ledger_entries
			WHERE voided_at IS NULL AND tracking_id IS NOT NULL
			  AND entry_type = 'warehouse_payment' AND direction = 'minus'
			GROUP BY tracking_id
		 ) wp ON wp.tracking_id = t.id
		 WHERE t.id = $1`,
		trackingID,
	).Scan(
		&warehouseID, &warehouseName, &carNumber, &label,
		&resp.Item.ChargedUSD, &resp.Item.ChargedCNY,
		&paidUSD, &paidCNY,
		&resp.Item.ZayavkaID, &resp.Item.ZayavkaName,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return models.CashPayableDetailResponse{}, 0, ErrCashMovementNotFound
	}
	if err != nil {
		return models.CashPayableDetailResponse{}, 0, err
	}
	resp.WarehouseName = warehouseName
	resp.CarNumber = carNumber
	resp.Item.Label = label
	resp.Item.WarehouseName = warehouseName
	resp.Item.PaidUSD = roundMoney(paidUSD)
	resp.Item.PaidCNY = roundMoney(paidCNY)
	resp.Item.RemainingUSD = roundMoney(resp.Item.ChargedUSD - paidUSD)
	resp.Item.RemainingCNY = roundMoney(resp.Item.ChargedCNY - paidCNY)
	resp.Item.WarehouseRemainingUSD = resp.Item.RemainingUSD
	resp.Item.WarehouseRemainingCNY = resp.Item.RemainingCNY

	zayavkas, err := r.listTrackingPayableZayavkas(ctx, trackingID)
	if err != nil {
		return models.CashPayableDetailResponse{}, 0, err
	}
	resp.Zayavkas = zayavkas
	return resp, warehouseID, nil
}

func (r *Repo) getTransferWarehousePayableDetail(
	ctx context.Context, transferID int64,
) (models.CashPayableDetailResponse, int64, error) {
	var (
		resp          models.CashPayableDetailResponse
		warehouseID   int64
		warehouseName string
		carNumber     string
		label         string
		paidUSD       float64
		paidCNY       float64
	)
	err := r.store.db.QueryRowContext(ctx,
		`SELECT COALESCE((SELECT le.warehouse_id FROM warehouse_ledger_entries le WHERE le.warehouse_transfer_id = wt.id AND le.entry_type = 'warehouse_transfer_charge' AND le.voided_at IS NULL ORDER BY le.id LIMIT 1), wt.from_warehouse_id), COALESCE(w.name, ''),
		        COALESCE(wt.car_number, ''),
		        COALESCE(NULLIF(btrim(wt.car_number), ''), 'Transfer #' || wt.id::text),
		        COALESCE(e.amount_usd, 0), COALESCE(e.amount_cny, 0),
		        COALESCE(wp.paid_usd, 0), COALESCE(wp.paid_cny, 0),
		        COALESCE(e.zayavka_id, 0), COALESCE(z.general_name, '')
		 FROM warehouse_transfers wt
		 LEFT JOIN warehouses w ON w.id = COALESCE((SELECT le.warehouse_id FROM warehouse_ledger_entries le WHERE le.warehouse_transfer_id = wt.id AND le.entry_type = 'warehouse_transfer_charge' AND le.voided_at IS NULL ORDER BY le.id LIMIT 1), wt.from_warehouse_id)
		 LEFT JOIN (
			SELECT warehouse_transfer_id,
			       SUM(amount_usd) AS amount_usd,
			       SUM(amount_cny) AS amount_cny,
			       MAX(zayavka_id) AS zayavka_id
			FROM warehouse_ledger_entries
			WHERE entry_type IN ('warehouse_transfer_charge', 'warehouse_extra_charge')
			  AND voided_at IS NULL AND warehouse_transfer_id IS NOT NULL
			GROUP BY warehouse_transfer_id
		 ) e ON e.warehouse_transfer_id = wt.id
		 LEFT JOIN zayavkas z ON z.id = e.zayavka_id
		 LEFT JOIN (
			SELECT warehouse_transfer_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM warehouse_ledger_entries
			WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL
			  AND entry_type = 'warehouse_payment' AND direction = 'minus'
			GROUP BY warehouse_transfer_id
		 ) wp ON wp.warehouse_transfer_id = wt.id
		 WHERE wt.id = $1`,
		transferID,
	).Scan(
		&warehouseID, &warehouseName, &carNumber, &label,
		&resp.Item.ChargedUSD, &resp.Item.ChargedCNY,
		&paidUSD, &paidCNY,
		&resp.Item.ZayavkaID, &resp.Item.ZayavkaName,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return models.CashPayableDetailResponse{}, 0, ErrCashMovementNotFound
	}
	if err != nil {
		return models.CashPayableDetailResponse{}, 0, err
	}
	resp.WarehouseName = warehouseName
	resp.CarNumber = carNumber
	resp.Item.Label = label
	resp.Item.WarehouseName = warehouseName
	resp.Item.PaidUSD = roundMoney(paidUSD)
	resp.Item.PaidCNY = roundMoney(paidCNY)
	resp.Item.RemainingUSD = roundMoney(resp.Item.ChargedUSD - paidUSD)
	resp.Item.RemainingCNY = roundMoney(resp.Item.ChargedCNY - paidCNY)
	resp.Item.WarehouseRemainingUSD = resp.Item.RemainingUSD
	resp.Item.WarehouseRemainingCNY = resp.Item.RemainingCNY

	zayavkas, err := r.listTransferPayableZayavkas(ctx, transferID)
	if err != nil {
		return models.CashPayableDetailResponse{}, 0, err
	}
	resp.Zayavkas = zayavkas
	return resp, warehouseID, nil
}

func (r *Repo) getTrackingPayableDetail(
	ctx context.Context, trackingID int64,
) (models.CashPayableDetailResponse, int64, error) {
	var (
		resp         models.CashPayableDetailResponse
		agentID      int64
		agentName    string
		carNumber    string
		label        string
		agentPaidUSD float64
		agentPaidCNY float64
	)
	err := r.store.db.QueryRowContext(ctx,
		`SELECT COALESCE(t.agent_id, 0), COALESCE(a.name, ''),
		        COALESCE(t.car_number, ''),
		        COALESCE(NULLIF(btrim(t.car_number), ''), 'Tracking #' || t.id::text),
		        COALESCE(e.amount_usd, 0), COALESCE(e.amount_cny, 0),
		        COALESCE(cp.paid_usd, 0), COALESCE(cp.paid_cny, 0),
		        COALESCE(ap.paid_usd, 0), COALESCE(ap.paid_cny, 0),
		        COALESCE(e.zayavka_id, t.zayavka_id, 0), COALESCE(z.general_name, '')
		 FROM trackings t
		 LEFT JOIN agents a ON a.id = t.agent_id
		 LEFT JOIN (
			SELECT tracking_id,
			       SUM(amount_usd) AS amount_usd,
			       SUM(amount_cny) AS amount_cny,
			       MAX(zayavka_id) AS zayavka_id
			FROM agent_ledger_entries
			WHERE entry_type = 'tracking_charge' AND voided_at IS NULL AND tracking_id IS NOT NULL
			GROUP BY tracking_id
		 ) e ON e.tracking_id = t.id
		 LEFT JOIN zayavkas z ON z.id = COALESCE(e.zayavka_id, t.zayavka_id)
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM cash_movements
			WHERE voided_at IS NULL AND tracking_id IS NOT NULL
			  AND kind IN ('receiver_tracking_in', 'receiver_advance_apply', 'receiver_cross_settle')
			GROUP BY tracking_id
		 ) cp ON cp.tracking_id = t.id
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM agent_ledger_entries
			WHERE voided_at IS NULL AND tracking_id IS NOT NULL
			  AND entry_type = 'agent_payment' AND direction = 'minus'
			GROUP BY tracking_id
		 ) ap ON ap.tracking_id = t.id
		 WHERE t.id = $1`,
		trackingID,
	).Scan(
		&agentID, &agentName, &carNumber, &label,
		&resp.Item.ChargedUSD, &resp.Item.ChargedCNY,
		&resp.Item.PaidUSD, &resp.Item.PaidCNY,
		&agentPaidUSD, &agentPaidCNY,
		&resp.Item.ZayavkaID, &resp.Item.ZayavkaName,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return models.CashPayableDetailResponse{}, 0, ErrCashMovementNotFound
	}
	if err != nil {
		return models.CashPayableDetailResponse{}, 0, err
	}
	resp.AgentName = agentName
	resp.CarNumber = carNumber
	resp.Item.Label = label
	resp.Item.RemainingUSD = roundMoney(resp.Item.ChargedUSD - resp.Item.PaidUSD)
	resp.Item.RemainingCNY = roundMoney(resp.Item.ChargedCNY - resp.Item.PaidCNY)
	resp.Item.AgentRemainingUSD = roundMoney(resp.Item.ChargedUSD - agentPaidUSD)
	resp.Item.AgentRemainingCNY = roundMoney(resp.Item.ChargedCNY - agentPaidCNY)

	zayavkas, err := r.listTrackingPayableZayavkas(ctx, trackingID)
	if err != nil {
		return models.CashPayableDetailResponse{}, 0, err
	}
	resp.Zayavkas = zayavkas
	return resp, agentID, nil
}

func (r *Repo) getTransferPayableDetail(
	ctx context.Context, transferID int64,
) (models.CashPayableDetailResponse, int64, error) {
	var (
		resp         models.CashPayableDetailResponse
		agentID      int64
		agentName    string
		carNumber    string
		label        string
		agentPaidUSD float64
		agentPaidCNY float64
	)
	err := r.store.db.QueryRowContext(ctx,
		`SELECT COALESCE(wt.agent_id, wt.declarant_agent_id, 0), COALESCE(a.name, ''),
		        COALESCE(wt.car_number, ''),
		        COALESCE(NULLIF(btrim(wt.car_number), ''), 'Transfer #' || wt.id::text),
		        COALESCE(e.amount_usd, 0), COALESCE(e.amount_cny, 0),
		        COALESCE(cp.paid_usd, 0), COALESCE(cp.paid_cny, 0),
		        COALESCE(ap.paid_usd, 0), COALESCE(ap.paid_cny, 0),
		        COALESCE(e.zayavka_id, 0), COALESCE(z.general_name, '')
		 FROM warehouse_transfers wt
		 LEFT JOIN agents a ON a.id = COALESCE(wt.agent_id, wt.declarant_agent_id)
		 LEFT JOIN (
			SELECT warehouse_transfer_id,
			       SUM(amount_usd) AS amount_usd,
			       SUM(amount_cny) AS amount_cny,
			       MAX(zayavka_id) AS zayavka_id
			FROM agent_ledger_entries
			WHERE entry_type = 'transfer_charge' AND voided_at IS NULL
			  AND warehouse_transfer_id IS NOT NULL
			GROUP BY warehouse_transfer_id
		 ) e ON e.warehouse_transfer_id = wt.id
		 LEFT JOIN zayavkas z ON z.id = e.zayavka_id
		 LEFT JOIN (
			SELECT warehouse_transfer_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM cash_movements
			WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL
			  AND kind IN ('receiver_tracking_in', 'receiver_advance_apply', 'receiver_cross_settle')
			GROUP BY warehouse_transfer_id
		 ) cp ON cp.warehouse_transfer_id = wt.id
		 LEFT JOIN (
			SELECT warehouse_transfer_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM agent_ledger_entries
			WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL
			  AND entry_type = 'agent_payment' AND direction = 'minus'
			GROUP BY warehouse_transfer_id
		 ) ap ON ap.warehouse_transfer_id = wt.id
		 WHERE wt.id = $1`,
		transferID,
	).Scan(
		&agentID, &agentName, &carNumber, &label,
		&resp.Item.ChargedUSD, &resp.Item.ChargedCNY,
		&resp.Item.PaidUSD, &resp.Item.PaidCNY,
		&agentPaidUSD, &agentPaidCNY,
		&resp.Item.ZayavkaID, &resp.Item.ZayavkaName,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return models.CashPayableDetailResponse{}, 0, ErrCashMovementNotFound
	}
	if err != nil {
		return models.CashPayableDetailResponse{}, 0, err
	}
	resp.AgentName = agentName
	resp.CarNumber = carNumber
	resp.Item.Label = label
	resp.Item.RemainingUSD = roundMoney(resp.Item.ChargedUSD - resp.Item.PaidUSD)
	resp.Item.RemainingCNY = roundMoney(resp.Item.ChargedCNY - resp.Item.PaidCNY)
	resp.Item.AgentRemainingUSD = roundMoney(resp.Item.ChargedUSD - agentPaidUSD)
	resp.Item.AgentRemainingCNY = roundMoney(resp.Item.ChargedCNY - agentPaidCNY)

	zayavkas, err := r.listTransferPayableZayavkas(ctx, transferID)
	if err != nil {
		return models.CashPayableDetailResponse{}, 0, err
	}
	resp.Zayavkas = zayavkas
	return resp, agentID, nil
}

func (r *Repo) listTrackingPayableZayavkas(ctx context.Context, trackingID int64) ([]models.CashPayableZayavka, error) {
	rows, err := r.store.db.QueryContext(ctx,
		`SELECT DISTINCT z.id, COALESCE(z.general_name, '')
		 FROM tracking_cargo_items tci
		 JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
		 JOIN zayavkas z ON z.id = c.zayavka_id
		 WHERE tci.tracking_id = $1
		 ORDER BY z.id`,
		trackingID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]models.CashPayableZayavka, 0)
	for rows.Next() {
		var item models.CashPayableZayavka
		if err := rows.Scan(&item.ID, &item.Name); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) listTransferPayableZayavkas(ctx context.Context, transferID int64) ([]models.CashPayableZayavka, error) {
	rows, err := r.store.db.QueryContext(ctx,
		`SELECT DISTINCT z.id, COALESCE(z.general_name, '')
		 FROM warehouse_transfer_lines tl
		 JOIN zayavkas z ON z.id = tl.zayavka_id
		 WHERE tl.transfer_id = $1 AND tl.zayavka_id IS NOT NULL
		 ORDER BY z.id`,
		transferID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]models.CashPayableZayavka, 0)
	for rows.Next() {
		var item models.CashPayableZayavka
		if err := rows.Scan(&item.ID, &item.Name); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) listCashMovementsForSource(ctx context.Context, kind string, id int64) ([]models.CashMovement, error) {
	query := cashMovementSelectSQL() + ` WHERE m.voided_at IS NULL`
	if kind == "tracking" {
		query += ` AND m.tracking_id = $1`
	} else {
		query += ` AND m.warehouse_transfer_id = $1`
	}
	query += ` ORDER BY m.created_at DESC, m.id DESC`
	rows, err := r.store.db.QueryContext(ctx, query, id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]models.CashMovement, 0)
	for rows.Next() {
		item, err := scanCashMovement(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) listAgentLedgerForSource(ctx context.Context, kind string, id int64) ([]models.AgentLedgerEntry, error) {
	query := `SELECT e.id, e.agent_id, COALESCE(a.name, ''), e.entry_type, e.direction,
	                 e.amount_usd, e.usd_cny_rate, e.amount_cny,
	                 COALESCE(e.tracking_id, 0), COALESCE(e.warehouse_transfer_id, 0),
	                 COALESCE(e.zayavka_id, 0), COALESCE(z.general_name, ''),
	                 COALESCE(e.comment, ''), COALESCE(e.created_by, 0), COALESCE(u.username, ''),
	                 e.created_at
	          FROM agent_ledger_entries e
	          LEFT JOIN agents a ON a.id = e.agent_id
	          LEFT JOIN zayavkas z ON z.id = e.zayavka_id
	          LEFT JOIN users u ON u.id = e.created_by
	          WHERE e.voided_at IS NULL`
	if kind == "tracking" {
		query += ` AND e.tracking_id = $1`
	} else {
		query += ` AND e.warehouse_transfer_id = $1`
	}
	query += ` ORDER BY e.created_at DESC, e.id DESC`
	rows, err := r.store.db.QueryContext(ctx, query, id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]models.AgentLedgerEntry, 0)
	for rows.Next() {
		var item models.AgentLedgerEntry
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID, &item.AgentID, &item.AgentName, &item.EntryType, &item.Direction,
			&item.AmountUSD, &item.UsdCnyRate, &item.AmountCNY,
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

func (r *Repo) listWarehouseLedgerForSource(ctx context.Context, kind string, id int64) ([]models.WarehouseLedgerEntry, error) {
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
	          WHERE e.voided_at IS NULL`
	if kind == "tracking" {
		query += ` AND e.tracking_id = $1`
	} else {
		query += ` AND e.warehouse_transfer_id = $1`
	}
	query += ` ORDER BY e.created_at DESC, e.id DESC`
	rows, err := r.store.db.QueryContext(ctx, query, id)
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
