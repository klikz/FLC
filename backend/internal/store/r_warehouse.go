package store

import (
	"context"
	"database/sql"
	"errors"
	"math"
	"fmt"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

var (
	ErrInvalidKirimQuantities  = errors.New("invalid kirim quantities")
	ErrKirimCommentRequired    = errors.New("kirim comment required")
	ErrInvalidChiqimQuantities = errors.New("invalid chiqim quantities")
	ErrInvalidExceptionCode    = errors.New("invalid exception code")
	ErrInvalidExceptionAmount  = errors.New("invalid exception amount")
	ErrKirimAlreadyComplete    = errors.New("kirim already complete")
	ErrBalanceNotAvailable     = errors.New("balance not available")
	ErrChiqimReceiverRequired  = errors.New("chiqim receiver required")
	ErrChiqimReceiverNotFound  = errors.New("chiqim receiver not found")
	ErrChiqimTransportRequired = errors.New("chiqim transport required")
)

func isValidExceptionCode(code string) bool {
	if code == "" {
		return false
	}
	for _, item := range models.WarehouseExceptionCodes {
		if item == code {
			return true
		}
	}
	return false
}

func (r *Repo) ListWarehouses(ctx context.Context, warehouseType string) ([]models.Warehouse, error) {
	query := `SELECT id, name, warehouse_type, created_at
		 FROM warehouses
		 WHERE deleted_at IS NULL`
	args := []any{}
	if warehouseType != "" {
		query += ` AND warehouse_type = $1`
		args = append(args, warehouseType)
	} else {
		query += ` AND warehouse_type IN ('tashqi', 'ichki')`
	}
	query += ` ORDER BY name`

	rows, err := r.store.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.Warehouse, 0)
	for rows.Next() {
		var item models.Warehouse
		var createdAt time.Time
		if err := rows.Scan(&item.ID, &item.Name, &item.WarehouseType, &createdAt); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) CreateWarehouse(ctx context.Context, name string, warehouseType string) (models.Warehouse, error) {
	if warehouseType != models.WarehouseTypeTashqi && warehouseType != models.WarehouseTypeIchki {
		warehouseType = models.WarehouseTypeTashqi
	}
	var item models.Warehouse
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`INSERT INTO warehouses (name, warehouse_type)
		 VALUES ($1, $2)
		 ON CONFLICT (name) DO UPDATE
		 SET deleted_at = NULL, warehouse_type = EXCLUDED.warehouse_type
		 RETURNING id, name, warehouse_type, created_at`,
		strings.TrimSpace(name),
		warehouseType,
	).Scan(&item.ID, &item.Name, &item.WarehouseType, &createdAt)
	if err != nil {
		return item, err
	}
	item.CreatedAt = createdAt.Format(time.RFC3339)
	return item, nil
}

func (r *Repo) DeleteWarehouse(ctx context.Context, id int64) error {
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE warehouses SET deleted_at = NOW()
		 WHERE id = $1
		   AND deleted_at IS NULL
		   AND warehouse_type <> $2`,
		id,
		models.WarehouseTypeTranzit,
	)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func validAgentType(agentType string) bool {
	return agentType == models.AgentTypeTracking || agentType == models.AgentTypeTransfer
}

func (r *Repo) ListAgents(ctx context.Context, agentType string) ([]models.Agent, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT id, name, agent_type, created_at
		 FROM agents
		 WHERE deleted_at IS NULL
		   AND ($1 = '' OR agent_type = $1)
		 ORDER BY agent_type, name`,
		agentType,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.Agent, 0)
	for rows.Next() {
		var item models.Agent
		var createdAt time.Time
		if err := rows.Scan(&item.ID, &item.Name, &item.AgentType, &createdAt); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) CreateAgent(ctx context.Context, name, agentType string) (models.Agent, error) {
	var item models.Agent
	var createdAt time.Time
	if !validAgentType(agentType) {
		return item, sql.ErrNoRows
	}
	trimmedName := strings.TrimSpace(name)
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return item, err
	}
	defer tx.Rollback()

	err = tx.QueryRowContext(
		ctx,
		`UPDATE agents
		 SET deleted_at = NULL
		 WHERE LOWER(name) = LOWER($1)
		   AND agent_type = $2
		   AND deleted_at IS NOT NULL
		 RETURNING id, name, agent_type, created_at`,
		trimmedName,
		agentType,
	).Scan(&item.ID, &item.Name, &item.AgentType, &createdAt)
	if err == sql.ErrNoRows {
		err = tx.QueryRowContext(
			ctx,
			`INSERT INTO agents (name, agent_type)
			 VALUES ($1, $2)
			 RETURNING id, name, agent_type, created_at`,
			trimmedName,
			agentType,
		).Scan(&item.ID, &item.Name, &item.AgentType, &createdAt)
	}
	if err != nil {
		return item, err
	}
	if err := tx.Commit(); err != nil {
		return item, err
	}
	item.CreatedAt = createdAt.Format(time.RFC3339)
	return item, nil
}

func (r *Repo) DeleteAgent(ctx context.Context, id int64) error {
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE agents SET deleted_at = NOW()
		 WHERE id = $1 AND deleted_at IS NULL`,
		id,
	)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (r *Repo) WarehouseExists(ctx context.Context, id int64) (bool, error) {
	var exists bool
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT EXISTS (SELECT 1 FROM warehouses WHERE id = $1 AND deleted_at IS NULL)`,
		id,
	).Scan(&exists)
	return exists, err
}

func (r *Repo) AgentExists(ctx context.Context, id int64) (bool, error) {
	var exists bool
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT EXISTS (SELECT 1 FROM agents WHERE id = $1 AND deleted_at IS NULL)`,
		id,
	).Scan(&exists)
	return exists, err
}

func (r *Repo) ListWarehouseCargoItems(ctx context.Context, warehouseID int64) ([]models.WarehouseCargoItem, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT c.id,
		        c.name,
		        COALESCE(c.model, ''),
		        c.quantity,
		        COALESCE(mu.short_name, mu.name, ''),
		        COALESCE(c.batch, ''),
		        z.id,
		        COALESCE(z.general_name, ''),
		        shipment.id,
		        shipment.car_number,
		        shipment.loading_date
		 FROM zayavka_cargo_items c
		 JOIN zayavkas z ON z.id = c.zayavka_id
		 JOIN LATERAL (
		     SELECT t.id,
		            t.car_number,
		            t.loading_date,
		            SUM(tci.shipped_quantity) OVER () AS shipped_quantity
		     FROM tracking_cargo_items tci
		     JOIN trackings t ON t.id = tci.tracking_id
		     WHERE tci.cargo_item_id = c.id
		       AND t.warehouse_id = $1
		       AND tci.shipped_quantity > 0
		     ORDER BY t.id DESC
		     LIMIT 1
		 ) shipment ON TRUE
		 LEFT JOIN measurement_units mu ON mu.id = c.measurement_unit_id
		 WHERE shipment.shipped_quantity > 0
		   AND NOT EXISTS (
		       SELECT 1
		       FROM warehouse_kirim_items k
		       WHERE k.warehouse_id = $1
		         AND k.cargo_item_id = c.id
		         AND k.accepted_quantity + k.rejected_quantity >= shipment.shipped_quantity
		   )
		 ORDER BY shipment.loading_date DESC, shipment.id DESC, c.sort_order, c.id`,
		warehouseID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseCargoItem, 0)
	for rows.Next() {
		var item models.WarehouseCargoItem
		var loadingDate time.Time
		if err := rows.Scan(
			&item.ID,
			&item.Name,
			&item.Model,
			&item.Quantity,
			&item.MeasurementUnit,
			&item.Batch,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.TrackingID,
			&item.CarNumber,
			&loadingDate,
		); err != nil {
			return nil, err
		}
		item.LoadingDate = loadingDate.Format("2006-01-02")
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) GetWarehouseByID(ctx context.Context, id int64) (models.Warehouse, error) {
	var item models.Warehouse
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT w.id, w.name, w.created_at,
		        COALESCE((
		            SELECT COUNT(*)::INT
		            FROM warehouse_balance_items b
		            WHERE b.warehouse_id = w.id AND b.status = 'omborda'
		        ), 0)
		 FROM warehouses w
		 WHERE w.id = $1 AND w.deleted_at IS NULL`,
		id,
	).Scan(&item.ID, &item.Name, &createdAt, &item.BalanceItemCount)
	if err != nil {
		return item, err
	}
	item.CreatedAt = createdAt.Format(time.RFC3339)
	return item, nil
}

func (r *Repo) ListWarehouseZayavkaCargoItems(
	ctx context.Context,
	warehouseID int64,
	zayavkaID int64,
) ([]models.WarehouseCargoItem, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT c.id,
		        c.name,
		        COALESCE(c.model, ''),
		        c.quantity,
		        c.quantity,
		        shipment.shipped_quantity,
		        COALESCE(k.accepted_quantity, 0),
		        COALESCE(k.rejected_quantity, 0),
		        GREATEST(shipment.shipped_quantity - COALESCE(k.accepted_quantity, 0) - COALESCE(k.rejected_quantity, 0), 0),
		        COALESCE(mu.short_name, mu.name, ''),
		        COALESCE(c.batch, ''),
		        z.id,
		        COALESCE(z.general_name, ''),
		        shipment.id,
		        shipment.car_number,
		        shipment.loading_date,
		        COALESCE(k.accepted_quantity + k.rejected_quantity >= shipment.shipped_quantity, FALSE),
		        COALESCE(to_char(k.accepted_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '')
		 FROM zayavka_cargo_items c
		 JOIN zayavkas z ON z.id = c.zayavka_id
		 JOIN LATERAL (
		     SELECT t.id,
		            t.car_number,
		            t.loading_date,
		            SUM(tci.shipped_quantity) OVER () AS shipped_quantity
		     FROM tracking_cargo_items tci
		     JOIN trackings t ON t.id = tci.tracking_id
		     WHERE tci.cargo_item_id = c.id
		       AND t.warehouse_id = $1
		       AND tci.shipped_quantity > 0
		     ORDER BY t.id DESC
		     LIMIT 1
		 ) shipment ON TRUE
		 LEFT JOIN measurement_units mu ON mu.id = c.measurement_unit_id
		 LEFT JOIN warehouse_kirim_items k
		   ON k.warehouse_id = $1 AND k.cargo_item_id = c.id
		 WHERE z.id = $2
		   AND shipment.shipped_quantity > 0
		 ORDER BY k.accepted_at NULLS FIRST, shipment.loading_date DESC, shipment.id DESC, c.sort_order, c.id`,
		warehouseID,
		zayavkaID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseCargoItem, 0)
	for rows.Next() {
		var item models.WarehouseCargoItem
		var loadingDate time.Time
		var acceptedAt string
		if err := rows.Scan(
			&item.ID,
			&item.Name,
			&item.Model,
			&item.Quantity,
			&item.PlannedQuantity,
			&item.ShippedQuantity,
			&item.AcceptedQuantity,
			&item.RejectedQuantity,
			&item.RemainingQuantity,
			&item.MeasurementUnit,
			&item.Batch,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.TrackingID,
			&item.CarNumber,
			&loadingDate,
			&item.IsComplete,
			&acceptedAt,
		); err != nil {
			return nil, err
		}
		item.LoadingDate = loadingDate.Format("2006-01-02")
		item.Accepted = item.IsComplete
		if acceptedAt != "" {
			item.AcceptedAt = acceptedAt
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

// kirimCommentRequired: kelgan son kutilgan qoldiqqa teng bo'lmasa izoh kerak.
func kirimCommentRequired(received, expected float64, comment string) bool {
	return math.Abs(received-expected) > 1e-9 && comment == ""
}

func (r *Repo) AcceptWarehouseKirim(
	ctx context.Context,
	warehouseID int64,
	request models.AcceptWarehouseKirimRequest,
	acceptedBy int64,
) error {
	cargoItemID := request.CargoItemID
	receivedQuantity := request.ReceivedQuantity
	acceptedQuantity := request.AcceptedQuantity
	rejectedQuantity := request.RejectedQuantity
	exceptionCode := strings.TrimSpace(request.ExceptionCode)
	comment := strings.TrimSpace(request.Comment)

	if receivedQuantity <= 0 {
		return ErrInvalidKirimQuantities
	}
	if acceptedQuantity < 0 || rejectedQuantity < 0 {
		return ErrInvalidKirimQuantities
	}
	if acceptedQuantity+rejectedQuantity != receivedQuantity {
		return ErrInvalidKirimQuantities
	}
	if rejectedQuantity > 0 && !isValidExceptionCode(exceptionCode) {
		return ErrInvalidExceptionCode
	}
	if err := validateExceptionAmount(rejectedQuantity, request.AmountUSD); err != nil {
		return err
	}

	var amountUSD, usdCnyRate, amountCNY float64
	if rejectedQuantity > 0 {
		settings, settingsErr := r.GetChinaTruckSettings(ctx)
		if settingsErr != nil {
			return settingsErr
		}
		var snapErr error
		amountUSD, usdCnyRate, amountCNY, snapErr = moneySnapshot(request.AmountUSD, request.UsdCnyRate, settings.UsdCnyRate)
		if snapErr != nil {
			return snapErr
		}
	}

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// Serialize receipts and tracking creation for this cargo item. Tracking
	// creation takes the same row lock before validating cumulative shipment.
	if err := tx.QueryRowContext(
		ctx,
		`SELECT id
		 FROM zayavka_cargo_items
		 WHERE id = $1
		 FOR UPDATE`,
		cargoItemID,
	).Scan(&cargoItemID); err != nil {
		return err
	}

	// Lock the authoritative receipt row separately; it is on the nullable side
	// of the detail query below and cannot safely be locked through that join.
	var lockedKirimID int64
	err = tx.QueryRowContext(
		ctx,
		`SELECT id
		 FROM warehouse_kirim_items
		 WHERE warehouse_id = $1 AND cargo_item_id = $2
		 FOR UPDATE`,
		warehouseID,
		cargoItemID,
	).Scan(&lockedKirimID)
	if err != nil && err != sql.ErrNoRows {
		return err
	}

	var trackingID int64
	var warehouseName string
	var carNumber string
	var loadingDate time.Time
	var agentID sql.NullInt64
	var agentName sql.NullString
	var regionID sql.NullInt64
	var regionName sql.NullString
	var zayavkaID int64
	var zayavkaName string
	var name string
	var model sql.NullString
	var plannedQuantity float64
	var shippedQuantity float64
	var measurementUnitID int64
	var measurementUnit string
	var batch sql.NullString
	var acceptedByUsername string
	var existingKirimID sql.NullInt64
	var existingAccepted float64
	var existingRejected float64

	err = tx.QueryRowContext(
		ctx,
		`SELECT shipment.id,
		        COALESCE(w.name, ''),
		        COALESCE(shipment.car_number, ''),
		        shipment.loading_date,
		        shipment.agent_id,
		        a.name,
		        z.region_id,
		        rg.name,
		        c.zayavka_id,
		        COALESCE(z.general_name, ''),
		        c.name,
		        c.model,
		        c.quantity,
		        shipment.shipped_quantity,
		        c.measurement_unit_id,
		        COALESCE(mu.short_name, mu.name, ''),
		        c.batch,
		        COALESCE(u.username, ''),
		        k.id,
		        COALESCE(k.accepted_quantity, 0),
		        COALESCE(k.rejected_quantity, 0)
		 FROM zayavka_cargo_items c
		 JOIN warehouses w ON w.id = $1
		 JOIN LATERAL (
		     SELECT t.id,
		            t.car_number,
		            t.loading_date,
		            t.agent_id,
		            SUM(tci.shipped_quantity) OVER () AS shipped_quantity
		     FROM tracking_cargo_items tci
		     JOIN trackings t ON t.id = tci.tracking_id
		     WHERE tci.cargo_item_id = c.id
		       AND t.warehouse_id = $1
		       AND tci.shipped_quantity > 0
		     ORDER BY t.id DESC
		     LIMIT 1
		 ) shipment ON TRUE
		 JOIN zayavkas z ON z.id = c.zayavka_id
		 LEFT JOIN agents a ON a.id = shipment.agent_id
		 LEFT JOIN regions rg ON rg.id = z.region_id
		 LEFT JOIN measurement_units mu ON mu.id = c.measurement_unit_id
		 LEFT JOIN users u ON u.id = $3
		 LEFT JOIN warehouse_kirim_items k
		   ON k.warehouse_id = $1 AND k.cargo_item_id = c.id
		 WHERE c.id = $2
		   AND w.deleted_at IS NULL
		   AND w.warehouse_type = 'tashqi'
		   AND shipment.shipped_quantity > 0`,
		warehouseID,
		cargoItemID,
		acceptedBy,
	).Scan(
		&trackingID,
		&warehouseName,
		&carNumber,
		&loadingDate,
		&agentID,
		&agentName,
		&regionID,
		&regionName,
		&zayavkaID,
		&zayavkaName,
		&name,
		&model,
		&plannedQuantity,
		&shippedQuantity,
		&measurementUnitID,
		&measurementUnit,
		&batch,
		&acceptedByUsername,
		&existingKirimID,
		&existingAccepted,
		&existingRejected,
	)
	if err != nil {
		return err
	}
	if existingAccepted+existingRejected >= shippedQuantity {
		return ErrKirimAlreadyComplete
	}

	remaining := shippedQuantity - existingAccepted - existingRejected
	// Faktda ko'proq kelishi mumkin; son kutilgandan farq qilsa izoh majburiy.
	if kirimCommentRequired(receivedQuantity, remaining, comment) {
		return ErrKirimCommentRequired
	}

	newAcceptedTotal := existingAccepted + acceptedQuantity
	newRejectedTotal := existingRejected + rejectedQuantity
	isNowComplete := newAcceptedTotal+newRejectedTotal >= shippedQuantity

	var kirimID int64
	if existingKirimID.Valid {
		kirimID = existingKirimID.Int64
		if _, err := tx.ExecContext(
			ctx,
			`UPDATE warehouse_kirim_items
			 SET accepted_quantity = $1,
			     rejected_quantity = $2,
			     shipped_quantity = $3,
			     is_complete = $4,
			     accepted_at = NOW()
			 WHERE id = $5`,
			newAcceptedTotal,
			newRejectedTotal,
			shippedQuantity,
			isNowComplete,
			kirimID,
		); err != nil {
			return err
		}
	} else {
		if err := tx.QueryRowContext(
			ctx,
			`INSERT INTO warehouse_kirim_items (
				warehouse_id, cargo_item_id, tracking_id, accepted_by,
				planned_quantity, shipped_quantity, accepted_quantity, rejected_quantity, is_complete
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			RETURNING id`,
			warehouseID,
			cargoItemID,
			trackingID,
			acceptedBy,
			plannedQuantity,
			shippedQuantity,
			newAcceptedTotal,
			newRejectedTotal,
			isNowComplete,
		).Scan(&kirimID); err != nil {
			return err
		}
	}

	var grnID int64
	if err := tx.QueryRowContext(
		ctx,
		`INSERT INTO warehouse_grn (warehouse_id, zayavka_id, tracking_id, created_by)
		 VALUES ($1, $2, $3, $4)
		 RETURNING id`,
		warehouseID,
		zayavkaID,
		trackingID,
		acceptedBy,
	).Scan(&grnID); err != nil {
		return err
	}
	if err := markTripArrivedTx(ctx, tx, models.TruckTripKindTracking, trackingID); err != nil {
		return err
	}

	var grnLineID int64
	if err := tx.QueryRowContext(
		ctx,
		`INSERT INTO warehouse_grn_lines (
			grn_id, cargo_item_id, planned_quantity, shipped_quantity,
			received_quantity, accepted_quantity, rejected_quantity,
			exception_code, comment, kirim_item_id
		) VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, ''), NULLIF($9, ''), $10)
		RETURNING id`,
		grnID,
		cargoItemID,
		plannedQuantity,
		shippedQuantity,
		receivedQuantity,
		acceptedQuantity,
		rejectedQuantity,
		exceptionCode,
		comment,
		kirimID,
	).Scan(&grnLineID); err != nil {
		return err
	}

	if rejectedQuantity > 0 {
		var exceptionID int64
		if err := tx.QueryRowContext(
			ctx,
			`INSERT INTO warehouse_exceptions (
				grn_line_id, warehouse_id, zayavka_id, cargo_item_id,
				exception_code, quantity, amount_usd, usd_cny_rate, amount_cny,
				comment, created_by, created_by_username
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NULLIF($10, ''), $11, $12)
			RETURNING id`,
			grnLineID,
			warehouseID,
			zayavkaID,
			cargoItemID,
			exceptionCode,
			rejectedQuantity,
			amountUSD,
			usdCnyRate,
			amountCNY,
			comment,
			acceptedBy,
			acceptedByUsername,
		).Scan(&exceptionID); err != nil {
			return err
		}
		if agentID.Valid {
			if err := r.createAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
				AgentID:              agentID.Int64,
				EntryType:            models.AgentLedgerEntryTypeWarehouseExceptionCharge,
				Direction:            models.AgentLedgerDirectionMinus,
				AmountUSD:            amountUSD,
				UsdCnyRate:           usdCnyRate,
				AmountCNY:            amountCNY,
				TrackingID:           trackingID,
				WarehouseExceptionID: exceptionID,
				ZayavkaID:            zayavkaID,
				Comment:              comment,
				CreatedBy:            acceptedBy,
			}); err != nil {
				return err
			}
		}
	}

	if _, err := tx.ExecContext(
		ctx,
		`INSERT INTO warehouse_kirim_transactions (
			kirim_item_id, grn_line_id,
			warehouse_id, warehouse_name, cargo_item_id, tracking_id,
			car_number, loading_date, agent_id, agent_name,
			zayavka_id, zayavka_name, region_id, region_name,
			cargo_name, cargo_model, cargo_quantity,
			measurement_unit_id, measurement_unit, batch,
			planned_quantity, shipped_quantity, received_quantity,
			accepted_quantity, rejected_quantity, exception_code, comment,
			accepted_by, accepted_by_username
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
			$15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, NULLIF($26, ''), NULLIF($27, ''), $28, $29
		)`,
		kirimID,
		grnLineID,
		warehouseID,
		warehouseName,
		cargoItemID,
		trackingID,
		carNumber,
		loadingDate,
		agentID,
		agentName,
		zayavkaID,
		zayavkaName,
		regionID,
		regionName,
		name,
		model,
		acceptedQuantity,
		measurementUnitID,
		measurementUnit,
		batch,
		plannedQuantity,
		shippedQuantity,
		receivedQuantity,
		acceptedQuantity,
		rejectedQuantity,
		exceptionCode,
		comment,
		acceptedBy,
		acceptedByUsername,
	); err != nil {
		return err
	}

	if acceptedQuantity > 0 {
		if _, err := tx.ExecContext(
			ctx,
			`INSERT INTO warehouse_balance_items (
				warehouse_id, cargo_item_id, kirim_item_id,
				name, model, quantity, measurement_unit_id, batch,
				zayavka_id, tracking_id, status
			) VALUES ($1, $2, $3, $4, NULLIF($5, ''), $6, NULLIF($7, 0), NULLIF($8, ''), $9, $10, 'omborda')
			ON CONFLICT (warehouse_id, cargo_item_id) DO UPDATE
			SET quantity = warehouse_balance_items.quantity + EXCLUDED.quantity`,
			warehouseID,
			cargoItemID,
			kirimID,
			name,
			model.String,
			acceptedQuantity,
			measurementUnitID,
			batch.String,
			zayavkaID,
			trackingID,
		); err != nil {
			return err
		}
	}

	if err := r.recalculateZayavkaWorkflowStatusTx(ctx, tx, zayavkaID); err != nil {
		return err
	}

	return tx.Commit()
}

func (r *Repo) ListWarehouseBalanceItems(ctx context.Context, warehouseID int64) ([]models.WarehouseBalanceItem, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT b.id,
		        b.cargo_item_id,
		        b.name,
		        COALESCE(b.model, ''),
		        b.quantity,
		        COALESCE(tci.shipped_quantity, 0),
		        COALESCE(k.accepted_quantity, 0),
		        GREATEST(b.quantity - COALESCE((
		            SELECT SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0))
		            FROM warehouse_transfer_lines tl
		            WHERE tl.balance_item_id = b.id AND tl.is_complete = FALSE
		        ), 0), 0),
		        COALESCE((
		            SELECT SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0))
		            FROM warehouse_transfer_lines tl
		            WHERE tl.balance_item_id = b.id AND tl.is_complete = FALSE
		        ), 0),
		        COALESCE(mu.short_name, mu.name, ''),
		        COALESCE(b.batch, ''),
		        b.zayavka_id,
		        COALESCE(z.general_name, ''),
		        b.tracking_id,
		        b.status,
		        EXISTS (
		            SELECT 1
		            FROM warehouse_exceptions e
		            WHERE e.cargo_item_id = b.cargo_item_id
		              AND e.warehouse_id = b.warehouse_id
		              AND e.status <> 'resolved'
		        ),
		        COALESCE(c.weight, 0),
		        COALESCE(c.volume_m3, 0),
		        COALESCE(c.quantity, b.quantity),
		        COALESCE(c.total_cost_usd, 0),
		        COALESCE(c.avg_unit_cost_usd, 0),
		        COALESCE(c.avg_unit_cost_cny, 0),
		        b.created_at
		 FROM warehouse_balance_items b
		 LEFT JOIN measurement_units mu ON mu.id = b.measurement_unit_id
		 LEFT JOIN zayavkas z ON z.id = b.zayavka_id
		 LEFT JOIN zayavka_cargo_items c ON c.id = b.cargo_item_id
		 LEFT JOIN tracking_cargo_items tci
		   ON tci.cargo_item_id = b.cargo_item_id AND tci.tracking_id = b.tracking_id
		 LEFT JOIN warehouse_kirim_items k
		   ON k.warehouse_id = b.warehouse_id AND k.cargo_item_id = b.cargo_item_id
		 WHERE b.warehouse_id = $1
		   AND b.status = 'omborda'
		   AND b.quantity > 0
		 ORDER BY b.created_at DESC, b.id DESC`,
		warehouseID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseBalanceItem, 0)
	for rows.Next() {
		var item models.WarehouseBalanceItem
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.CargoItemID,
			&item.Name,
			&item.Model,
			&item.Quantity,
			&item.ShippedQuantity,
			&item.AcceptedQuantity,
			&item.AvailableQuantity,
			&item.InTransitQuantity,
			&item.MeasurementUnit,
			&item.Batch,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.TrackingID,
			&item.Status,
			&item.HasOpenException,
			&item.Weight,
			&item.VolumeM3,
			&item.PlannedQuantity,
			&item.TotalCostUSD,
			&item.AvgUnitCostUSD,
			&item.AvgUnitCostCNY,
			&createdAt,
		); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) GetWarehouseBalanceItemDetail(
	ctx context.Context,
	warehouseID int64,
	balanceItemID int64,
) (models.WarehouseBalanceItemDetail, error) {
	var empty models.WarehouseBalanceItemDetail

	warehouse, err := r.GetWarehouseByID(ctx, warehouseID)
	if err != nil {
		return empty, err
	}

	var item models.WarehouseBalanceItem
	var createdAt time.Time
	err = r.store.db.QueryRowContext(
		ctx,
		`SELECT b.id,
		        b.cargo_item_id,
		        b.name,
		        COALESCE(b.model, ''),
		        b.quantity,
		        COALESCE(tci.shipped_quantity, 0),
		        COALESCE(k.accepted_quantity, 0),
		        GREATEST(b.quantity - COALESCE((
		            SELECT SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0))
		            FROM warehouse_transfer_lines tl
		            WHERE tl.balance_item_id = b.id AND tl.is_complete = FALSE
		        ), 0), 0),
		        COALESCE((
		            SELECT SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0))
		            FROM warehouse_transfer_lines tl
		            WHERE tl.balance_item_id = b.id AND tl.is_complete = FALSE
		        ), 0),
		        COALESCE(mu.short_name, mu.name, ''),
		        COALESCE(b.batch, ''),
		        b.zayavka_id,
		        COALESCE(z.general_name, ''),
		        b.tracking_id,
		        b.status,
		        EXISTS (
		            SELECT 1
		            FROM warehouse_exceptions e
		            WHERE e.cargo_item_id = b.cargo_item_id
		              AND e.warehouse_id = b.warehouse_id
		              AND e.status <> 'resolved'
		        ),
		        b.created_at
		 FROM warehouse_balance_items b
		 LEFT JOIN measurement_units mu ON mu.id = b.measurement_unit_id
		 LEFT JOIN zayavkas z ON z.id = b.zayavka_id
		 LEFT JOIN tracking_cargo_items tci
		   ON tci.cargo_item_id = b.cargo_item_id AND tci.tracking_id = b.tracking_id
		 LEFT JOIN warehouse_kirim_items k
		   ON k.warehouse_id = b.warehouse_id AND k.cargo_item_id = b.cargo_item_id
		 WHERE b.id = $1 AND b.warehouse_id = $2`,
		balanceItemID,
		warehouseID,
	).Scan(
		&item.ID,
		&item.CargoItemID,
		&item.Name,
		&item.Model,
		&item.Quantity,
		&item.ShippedQuantity,
		&item.AcceptedQuantity,
		&item.AvailableQuantity,
		&item.InTransitQuantity,
		&item.MeasurementUnit,
		&item.Batch,
		&item.ZayavkaID,
		&item.ZayavkaName,
		&item.TrackingID,
		&item.Status,
		&item.HasOpenException,
		&createdAt,
	)
	if err != nil {
		return empty, err
	}
	item.CreatedAt = createdAt.Format(time.RFC3339)

	detail := models.WarehouseBalanceItemDetail{
		Warehouse:     warehouse,
		BalanceItem:   item,
		KirimHistory:  make([]models.WarehouseKirimHistoryItem, 0),
		Exceptions:    make([]models.WarehouseException, 0),
		Transfers:     make([]models.BalanceTransferHistoryItem, 0),
		ChiqimHistory: make([]models.WarehouseChiqimHistoryItem, 0),
		UnitCosts:     make([]models.CargoUnitCost, 0),
	}

	_ = r.store.db.QueryRowContext(
		ctx,
		`SELECT COALESCE(quantity, 0),
		        COALESCE(total_cost_usd, 0),
		        COALESCE(total_cost_cny, 0),
		        COALESCE(avg_unit_cost_usd, 0),
		        COALESCE(avg_unit_cost_cny, 0)
		 FROM zayavka_cargo_items
		 WHERE id = $1`,
		item.CargoItemID,
	).Scan(
		&detail.CostSummary.Quantity,
		&detail.CostSummary.TotalCostUSD,
		&detail.CostSummary.TotalCostCNY,
		&detail.CostSummary.AvgUnitCostUSD,
		&detail.CostSummary.AvgUnitCostCNY,
	)
	item.TotalCostUSD = detail.CostSummary.TotalCostUSD
	item.AvgUnitCostUSD = detail.CostSummary.AvgUnitCostUSD
	item.AvgUnitCostCNY = detail.CostSummary.AvgUnitCostCNY
	detail.BalanceItem = item

	unitCosts, err := r.ListCargoUnitCosts(ctx, 0, item.CargoItemID, 0, 0)
	if err != nil {
		return empty, err
	}
	detail.UnitCosts = unitCosts

	if item.TrackingID > 0 {
		var tracking models.BalanceTrackingInfo
		var loadingDate sql.NullTime
		err = r.store.db.QueryRowContext(
			ctx,
			`SELECT t.id,
			        COALESCE(t.car_number, ''),
			        t.loading_date,
			        COALESCE(t.agent_id, 0),
			        COALESCE(a.name, ''),
			        COALESCE(t.warehouse_id, 0),
			        COALESCE(w.name, '')
			 FROM trackings t
			 LEFT JOIN agents a ON a.id = t.agent_id
			 LEFT JOIN warehouses w ON w.id = t.warehouse_id
			 WHERE t.id = $1`,
			item.TrackingID,
		).Scan(
			&tracking.ID,
			&tracking.CarNumber,
			&loadingDate,
			&tracking.AgentID,
			&tracking.AgentName,
			&tracking.WarehouseID,
			&tracking.WarehouseName,
		)
		if err == nil {
			if loadingDate.Valid {
				tracking.LoadingDate = loadingDate.Time.Format("2006-01-02")
			}
			detail.Tracking = &tracking
		} else if err != sql.ErrNoRows {
			return empty, err
		}
	}

	kirimRows, err := r.store.db.QueryContext(
		ctx,
		`SELECT t.id,
		        t.kirim_item_id,
		        t.warehouse_id,
		        t.warehouse_name,
		        t.cargo_item_id,
		        t.cargo_name,
		        COALESCE(t.cargo_model, ''),
		        COALESCE(t.accepted_quantity, t.cargo_quantity, 0),
		        COALESCE(t.measurement_unit, ''),
		        COALESCE(t.batch, ''),
		        t.zayavka_id,
		        t.zayavka_name,
		        COALESCE(t.region_id, 0),
		        COALESCE(t.region_name, ''),
		        t.tracking_id,
		        t.car_number,
		        COALESCE(to_char(t.loading_date, 'YYYY-MM-DD'), ''),
		        COALESCE(t.agent_id, 0),
		        COALESCE(t.agent_name, ''),
		        t.accepted_by_username,
		        COALESCE(t.accepted_by, 0),
		        t.accepted_at,
		        COALESCE(t.planned_quantity, 0),
		        COALESCE(t.shipped_quantity, 0),
		        COALESCE(t.received_quantity, 0),
		        COALESCE(t.accepted_quantity, 0),
		        COALESCE(t.rejected_quantity, 0),
		        COALESCE(t.exception_code, ''),
		        COALESCE(t.comment, '')
		 FROM warehouse_kirim_transactions t
		 WHERE t.warehouse_id = $1 AND t.cargo_item_id = $2
		 ORDER BY t.accepted_at DESC, t.id DESC`,
		warehouseID,
		item.CargoItemID,
	)
	if err != nil {
		return empty, err
	}
	defer kirimRows.Close()
	for kirimRows.Next() {
		var row models.WarehouseKirimHistoryItem
		var acceptedAt time.Time
		if err := kirimRows.Scan(
			&row.ID,
			&row.KirimItemID,
			&row.WarehouseID,
			&row.WarehouseName,
			&row.CargoItemID,
			&row.Name,
			&row.Model,
			&row.Quantity,
			&row.MeasurementUnit,
			&row.Batch,
			&row.ZayavkaID,
			&row.ZayavkaName,
			&row.RegionID,
			&row.RegionName,
			&row.TrackingID,
			&row.CarNumber,
			&row.LoadingDate,
			&row.AgentID,
			&row.AgentName,
			&row.AcceptedBy,
			&row.AcceptedByUserID,
			&acceptedAt,
			&row.PlannedQuantity,
			&row.ShippedQuantity,
			&row.ReceivedQuantity,
			&row.AcceptedQuantity,
			&row.RejectedQuantity,
			&row.ExceptionCode,
			&row.Comment,
		); err != nil {
			return empty, err
		}
		row.AcceptedAt = acceptedAt.Format(time.RFC3339)
		detail.KirimHistory = append(detail.KirimHistory, row)
	}
	if err := kirimRows.Err(); err != nil {
		return empty, err
	}

	exceptions, err := r.ListWarehouseExceptions(ctx, warehouseID, WarehouseExceptionFilter{
		CargoItemID: item.CargoItemID,
	})
	if err != nil {
		return empty, err
	}
	detail.Exceptions = exceptions

	transferRows, err := r.store.db.QueryContext(
		ctx,
		`SELECT t.id,
		        t.from_warehouse_id,
		        COALESCE(fw.name, ''),
		        t.to_warehouse_id,
		        COALESCE(tw.name, ''),
		        t.car_number,
		        to_char(t.loading_date, 'YYYY-MM-DD'),
		        COALESCE(t.driver_name, ''),
		        t.status,
		        tl.shipped_quantity,
		        tl.received_quantity,
		        tl.accepted_quantity,
		        tl.rejected_quantity,
		        tl.is_complete,
		        tl.created_at
		 FROM warehouse_transfer_lines tl
		 JOIN warehouse_transfers t ON t.id = tl.transfer_id
		 LEFT JOIN warehouses fw ON fw.id = t.from_warehouse_id
		 LEFT JOIN warehouses tw ON tw.id = t.to_warehouse_id
		 WHERE tl.cargo_item_id = $1
		   AND (t.from_warehouse_id = $2 OR t.to_warehouse_id = $2 OR tl.balance_item_id = $3)
		 ORDER BY tl.created_at DESC, tl.id DESC`,
		item.CargoItemID,
		warehouseID,
		balanceItemID,
	)
	if err != nil {
		return empty, err
	}
	defer transferRows.Close()
	for transferRows.Next() {
		var row models.BalanceTransferHistoryItem
		var created time.Time
		if err := transferRows.Scan(
			&row.TransferID,
			&row.FromWarehouseID,
			&row.FromWarehouseName,
			&row.ToWarehouseID,
			&row.ToWarehouseName,
			&row.CarNumber,
			&row.LoadingDate,
			&row.DriverName,
			&row.Status,
			&row.ShippedQuantity,
			&row.ReceivedQuantity,
			&row.AcceptedQuantity,
			&row.RejectedQuantity,
			&row.IsComplete,
			&created,
		); err != nil {
			return empty, err
		}
		row.CreatedAt = created.Format(time.RFC3339)
		detail.Transfers = append(detail.Transfers, row)
	}
	if err := transferRows.Err(); err != nil {
		return empty, err
	}

	chiqimRows, err := r.store.db.QueryContext(
		ctx,
		`SELECT t.id,
		        t.balance_item_id,
		        t.warehouse_id,
		        t.warehouse_name,
		        t.cargo_item_id,
		        t.cargo_name,
		        COALESCE(t.cargo_model, ''),
		        t.dispatched_quantity,
		        t.balance_after,
		        COALESCE(t.measurement_unit, ''),
		        COALESCE(t.batch, ''),
		        t.zayavka_id,
		        t.zayavka_name,
		        COALESCE(t.region_id, 0),
		        COALESCE(t.region_name, ''),
		        COALESCE(t.tracking_id, 0),
		        COALESCE(t.car_number, ''),
		        COALESCE(to_char(t.loading_date, 'YYYY-MM-DD'), ''),
		        COALESCE(t.recipient_name, ''),
		        t.dispatched_by_username,
		        COALESCE(t.dispatched_by, 0),
		        t.dispatched_at,
		        COALESCE(t.comment, '')
		 FROM warehouse_chiqim_transactions t
		 WHERE t.warehouse_id = $1 AND t.balance_item_id = $2
		 ORDER BY t.dispatched_at DESC, t.id DESC`,
		warehouseID,
		balanceItemID,
	)
	if err != nil {
		return empty, err
	}
	defer chiqimRows.Close()
	for chiqimRows.Next() {
		var row models.WarehouseChiqimHistoryItem
		var dispatchedAt time.Time
		if err := chiqimRows.Scan(
			&row.ID,
			&row.BalanceItemID,
			&row.WarehouseID,
			&row.WarehouseName,
			&row.CargoItemID,
			&row.Name,
			&row.Model,
			&row.DispatchedQuantity,
			&row.BalanceAfter,
			&row.MeasurementUnit,
			&row.Batch,
			&row.ZayavkaID,
			&row.ZayavkaName,
			&row.RegionID,
			&row.RegionName,
			&row.TrackingID,
			&row.CarNumber,
			&row.LoadingDate,
			&row.RecipientName,
			&row.DispatchedBy,
			&row.DispatchedByUserID,
			&dispatchedAt,
			&row.Comment,
		); err != nil {
			return empty, err
		}
		row.DispatchedAt = dispatchedAt.Format(time.RFC3339)
		detail.ChiqimHistory = append(detail.ChiqimHistory, row)
	}
	if err := chiqimRows.Err(); err != nil {
		return empty, err
	}

	return detail, nil
}

// DispatchWarehouseChiqim bitta GDN (chiqim hujjati) yaratadi: bir nechta balans qatori,
// ichki ombor uchun mijoz va mashina ma'lumotlari bilan. To'liq chiqarilgan qator
// 'chiqarilgan' statusiga o'tadi va balansdan yo'qoladi. Qaytaradi: GDN id.
func (r *Repo) DispatchWarehouseChiqim(
	ctx context.Context,
	warehouseID int64,
	request models.AcceptWarehouseChiqimRequest,
	dispatchedBy int64,
) (int64, error) {
	lines := request.NormalizedLines()
	if len(lines) == 0 {
		return 0, ErrInvalidChiqimQuantities
	}
	seen := make(map[int64]struct{}, len(lines))
	for _, line := range lines {
		if line.BalanceItemID <= 0 || line.DispatchedQuantity <= 0 {
			return 0, ErrInvalidChiqimQuantities
		}
		if _, dup := seen[line.BalanceItemID]; dup {
			return 0, ErrInvalidChiqimQuantities
		}
		seen[line.BalanceItemID] = struct{}{}
	}

	recipientName := strings.TrimSpace(request.RecipientName)
	carNumber := strings.TrimSpace(request.CarNumber)
	driverName := strings.TrimSpace(request.DriverName)
	driverPhone := strings.TrimSpace(request.DriverPhone)
	receiverID := request.ReceiverID

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()

	var warehouseType string
	if err := tx.QueryRowContext(
		ctx,
		`SELECT warehouse_type FROM warehouses WHERE id = $1 AND deleted_at IS NULL`,
		warehouseID,
	).Scan(&warehouseType); err != nil {
		return 0, err
	}
	if warehouseType == models.WarehouseTypeIchki {
		if receiverID <= 0 {
			return 0, ErrChiqimReceiverRequired
		}
		if carNumber == "" {
			return 0, ErrChiqimTransportRequired
		}
	}
	if receiverID > 0 {
		if err := tx.QueryRowContext(
			ctx,
			`SELECT name FROM receivers WHERE id = $1`,
			receiverID,
		).Scan(&recipientName); err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				return 0, ErrChiqimReceiverNotFound
			}
			return 0, err
		}
	}

	var dispatchedByUsername string
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COALESCE((SELECT username FROM users WHERE id = $1), '')`,
		dispatchedBy,
	).Scan(&dispatchedByUsername); err != nil {
		return 0, err
	}

	var gdnID int64
	if err := tx.QueryRowContext(
		ctx,
		`INSERT INTO warehouse_gdn (
			warehouse_id, recipient_name, created_by,
			receiver_id, car_number, driver_name, driver_phone, truck_id
		) VALUES ($1, NULLIF($2, ''), $3, NULLIF($4, 0), NULLIF($5, ''), NULLIF($6, ''), NULLIF($7, ''), NULLIF($8, 0))
		RETURNING id`,
		warehouseID,
		recipientName,
		dispatchedBy,
		receiverID,
		carNumber,
		driverName,
		driverPhone,
		request.TruckID,
	).Scan(&gdnID); err != nil {
		return 0, err
	}

	meta := chiqimGdnMeta{
		recipientName:        recipientName,
		receiverID:           receiverID,
		carNumber:            carNumber,
		driverName:           driverName,
		driverPhone:          driverPhone,
		dispatchedBy:         dispatchedBy,
		dispatchedByUsername: dispatchedByUsername,
	}
	for _, line := range lines {
		if err := dispatchWarehouseChiqimLineTx(ctx, tx, warehouseID, gdnID, line, meta); err != nil {
			return 0, err
		}
	}

	if err := tx.Commit(); err != nil {
		return 0, err
	}
	return gdnID, nil
}

type chiqimGdnMeta struct {
	recipientName        string
	receiverID           int64
	carNumber            string
	driverName           string
	driverPhone          string
	dispatchedBy         int64
	dispatchedByUsername string
}

func dispatchWarehouseChiqimLineTx(
	ctx context.Context,
	tx *sql.Tx,
	warehouseID int64,
	gdnID int64,
	line models.WarehouseChiqimLineInput,
	meta chiqimGdnMeta,
) error {
	balanceItemID := line.BalanceItemID
	dispatchedQuantity := line.DispatchedQuantity
	comment := strings.TrimSpace(line.Comment)

	var balanceID int64
	var cargoItemID int64
	var currentQuantity float64
	var status string
	var warehouseName string
	var trackingID int64
	var carNumber string
	var loadingDate sql.NullTime
	var zayavkaID int64
	var zayavkaName string
	var regionID sql.NullInt64
	var regionName sql.NullString
	var name string
	var model sql.NullString
	var measurementUnit string
	var batch sql.NullString

	err := tx.QueryRowContext(
		ctx,
		`SELECT b.id,
		        b.cargo_item_id,
		        b.quantity,
		        b.status,
		        COALESCE(w.name, ''),
		        b.tracking_id,
		        COALESCE(t.car_number, ''),
		        t.loading_date,
		        b.zayavka_id,
		        COALESCE(z.general_name, ''),
		        z.region_id,
		        rg.name,
		        b.name,
		        b.model,
		        COALESCE(mu.short_name, mu.name, ''),
		        b.batch
		 FROM warehouse_balance_items b
		 JOIN warehouses w ON w.id = b.warehouse_id
		 LEFT JOIN trackings t ON t.id = b.tracking_id
		 LEFT JOIN zayavkas z ON z.id = b.zayavka_id
		 LEFT JOIN regions rg ON rg.id = z.region_id
		 LEFT JOIN measurement_units mu ON mu.id = b.measurement_unit_id
		 WHERE b.id = $1 AND b.warehouse_id = $2
		 FOR UPDATE OF b`,
		balanceItemID,
		warehouseID,
	).Scan(
		&balanceID,
		&cargoItemID,
		&currentQuantity,
		&status,
		&warehouseName,
		&trackingID,
		&carNumber,
		&loadingDate,
		&zayavkaID,
		&zayavkaName,
		&regionID,
		&regionName,
		&name,
		&model,
		&measurementUnit,
		&batch,
	)
	if err != nil {
		return err
	}
	if status != models.WarehouseBalanceStatusOmborda {
		return ErrBalanceNotAvailable
	}
	var available float64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT GREATEST($1 - COALESCE((
		            SELECT SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0))
		            FROM warehouse_transfer_lines tl
		            WHERE tl.balance_item_id = $2 AND tl.is_complete = FALSE
		        ), 0), 0)`,
		currentQuantity,
		balanceItemID,
	).Scan(&available); err != nil {
		return err
	}
	if dispatchedQuantity > available {
		return ErrInvalidChiqimQuantities
	}

	balanceAfter := currentQuantity - dispatchedQuantity
	newStatus := models.WarehouseBalanceStatusOmborda
	if balanceAfter <= 0 {
		newStatus = models.WarehouseBalanceStatusChiqarilgan
		balanceAfter = 0
	}

	var gdnLineID int64
	if err := tx.QueryRowContext(
		ctx,
		`INSERT INTO warehouse_gdn_lines (
			gdn_id, balance_item_id, cargo_item_id,
			available_quantity, dispatched_quantity, comment
		) VALUES ($1, $2, $3, $4, $5, NULLIF($6, ''))
		RETURNING id`,
		gdnID,
		balanceID,
		cargoItemID,
		currentQuantity,
		dispatchedQuantity,
		comment,
	).Scan(&gdnLineID); err != nil {
		return err
	}

	if _, err := tx.ExecContext(
		ctx,
		`INSERT INTO warehouse_chiqim_transactions (
			gdn_line_id, balance_item_id,
			warehouse_id, warehouse_name, cargo_item_id, tracking_id,
			car_number, loading_date,
			zayavka_id, zayavka_name, region_id, region_name,
			cargo_name, cargo_model, measurement_unit, batch,
			available_quantity, dispatched_quantity, balance_after,
			recipient_name, comment, dispatched_by, dispatched_by_username,
			gdn_id, receiver_id, dispatch_car_number, driver_name, driver_phone
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
			$13, $14, $15, $16, $17, $18, $19, NULLIF($20, ''), NULLIF($21, ''), $22, $23,
			$24, NULLIF($25, 0), NULLIF($26, ''), NULLIF($27, ''), NULLIF($28, '')
		)`,
		gdnLineID,
		balanceID,
		warehouseID,
		warehouseName,
		cargoItemID,
		trackingID,
		carNumber,
		loadingDate,
		zayavkaID,
		zayavkaName,
		regionID,
		regionName,
		name,
		model,
		measurementUnit,
		batch,
		currentQuantity,
		dispatchedQuantity,
		balanceAfter,
		meta.recipientName,
		comment,
		meta.dispatchedBy,
		meta.dispatchedByUsername,
		gdnID,
		meta.receiverID,
		meta.carNumber,
		meta.driverName,
		meta.driverPhone,
	); err != nil {
		return err
	}

	_, err = tx.ExecContext(
		ctx,
		`UPDATE warehouse_balance_items
		 SET quantity = $1, status = $2
		 WHERE id = $3`,
		balanceAfter,
		newStatus,
		balanceID,
	)
	return err
}

func (r *Repo) ListRecentWarehouseChiqimItems(
	ctx context.Context,
	warehouseID int64,
	limit int,
) ([]models.WarehouseChiqimHistoryItem, error) {
	return r.listWarehouseChiqimTransactions(ctx, warehouseID, limit)
}

func (r *Repo) listWarehouseChiqimTransactions(
	ctx context.Context,
	warehouseID int64,
	limit int,
) ([]models.WarehouseChiqimHistoryItem, error) {
	query := `SELECT t.id,
	               t.balance_item_id,
	               t.warehouse_id,
	               t.warehouse_name,
	               t.cargo_item_id,
	               t.cargo_name,
	               COALESCE(t.cargo_model, ''),
	               t.dispatched_quantity,
	               t.balance_after,
	               COALESCE(t.measurement_unit, ''),
	               COALESCE(t.batch, ''),
	               t.zayavka_id,
	               t.zayavka_name,
	               COALESCE(t.region_id, 0),
	               COALESCE(t.region_name, ''),
	               COALESCE(t.tracking_id, 0),
	               COALESCE(t.car_number, ''),
	               COALESCE(to_char(t.loading_date, 'YYYY-MM-DD'), ''),
	               COALESCE(t.recipient_name, ''),
	               t.dispatched_by_username,
	               COALESCE(t.dispatched_by, 0),
	               t.dispatched_at,
	               COALESCE(t.comment, ''),
	               COALESCE(t.gdn_id, 0),
	               COALESCE(t.receiver_id, 0),
	               COALESCE(t.dispatch_car_number, ''),
	               COALESCE(t.driver_name, ''),
	               COALESCE(t.driver_phone, '')
	        FROM warehouse_chiqim_transactions t
	        WHERE t.warehouse_id = $1
	        ORDER BY t.dispatched_at DESC, t.id DESC`

	args := []any{warehouseID}
	if limit > 0 {
		query += ` LIMIT $2`
		args = append(args, limit)
	}

	rows, err := r.store.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseChiqimHistoryItem, 0)
	for rows.Next() {
		var item models.WarehouseChiqimHistoryItem
		var dispatchedAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.BalanceItemID,
			&item.WarehouseID,
			&item.WarehouseName,
			&item.CargoItemID,
			&item.Name,
			&item.Model,
			&item.DispatchedQuantity,
			&item.BalanceAfter,
			&item.MeasurementUnit,
			&item.Batch,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.RegionID,
			&item.RegionName,
			&item.TrackingID,
			&item.CarNumber,
			&item.LoadingDate,
			&item.RecipientName,
			&item.DispatchedBy,
			&item.DispatchedByUserID,
			&dispatchedAt,
			&item.Comment,
			&item.GdnID,
			&item.ReceiverID,
			&item.DispatchCarNumber,
			&item.DriverName,
			&item.DriverPhone,
		); err != nil {
			return nil, err
		}
		item.DispatchedAt = dispatchedAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) ListRecentWarehouseKirimItems(
	ctx context.Context,
	warehouseID int64,
	limit int,
) ([]models.WarehouseKirimHistoryItem, error) {
	return r.listWarehouseKirimTransactions(ctx, warehouseID, limit)
}

func (r *Repo) ListWarehouseKirimTransactions(
	ctx context.Context,
	warehouseID int64,
	limit int,
) ([]models.WarehouseKirimHistoryItem, error) {
	return r.listWarehouseKirimTransactions(ctx, warehouseID, limit)
}

func (r *Repo) listWarehouseKirimTransactions(
	ctx context.Context,
	warehouseID int64,
	limit int,
) ([]models.WarehouseKirimHistoryItem, error) {
	query := `SELECT t.id,
	               t.kirim_item_id,
	               t.warehouse_id,
	               t.warehouse_name,
	               t.cargo_item_id,
	               t.cargo_name,
	               COALESCE(t.cargo_model, ''),
	               COALESCE(t.accepted_quantity, t.cargo_quantity, 0),
	               COALESCE(t.measurement_unit, ''),
	               COALESCE(t.batch, ''),
	               t.zayavka_id,
	               t.zayavka_name,
	               COALESCE(t.region_id, 0),
	               COALESCE(t.region_name, ''),
	               t.tracking_id,
	               t.car_number,
	               COALESCE(to_char(t.loading_date, 'YYYY-MM-DD'), ''),
	               COALESCE(t.agent_id, 0),
	               COALESCE(t.agent_name, ''),
	               t.accepted_by_username,
	               COALESCE(t.accepted_by, 0),
	               t.accepted_at,
	               COALESCE(t.planned_quantity, 0),
	               COALESCE(t.shipped_quantity, 0),
	               COALESCE(t.received_quantity, 0),
	               COALESCE(t.accepted_quantity, 0),
	               COALESCE(t.rejected_quantity, 0),
	               COALESCE(t.exception_code, ''),
	               COALESCE(t.comment, '')
	        FROM warehouse_kirim_transactions t
	        WHERE t.warehouse_id = $1
	        ORDER BY t.accepted_at DESC, t.id DESC`

	args := []any{warehouseID}
	if limit > 0 {
		query += ` LIMIT $2`
		args = append(args, limit)
	}

	rows, err := r.store.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseKirimHistoryItem, 0)
	for rows.Next() {
		var item models.WarehouseKirimHistoryItem
		var acceptedAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.KirimItemID,
			&item.WarehouseID,
			&item.WarehouseName,
			&item.CargoItemID,
			&item.Name,
			&item.Model,
			&item.Quantity,
			&item.MeasurementUnit,
			&item.Batch,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.RegionID,
			&item.RegionName,
			&item.TrackingID,
			&item.CarNumber,
			&item.LoadingDate,
			&item.AgentID,
			&item.AgentName,
			&item.AcceptedBy,
			&item.AcceptedByUserID,
			&acceptedAt,
			&item.PlannedQuantity,
			&item.ShippedQuantity,
			&item.ReceivedQuantity,
			&item.AcceptedQuantity,
			&item.RejectedQuantity,
			&item.ExceptionCode,
			&item.Comment,
		); err != nil {
			return nil, err
		}
		item.AcceptedAt = acceptedAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

type WarehouseExceptionFilter struct {
	Status        string
	ExceptionCode string
	CargoItemID   int64
	OpenOnly      bool
	FromDate      string
	ToDate        string
	Limit         int
}

func (r *Repo) ListWarehouseExceptions(
	ctx context.Context,
	warehouseID int64,
	filter WarehouseExceptionFilter,
) ([]models.WarehouseException, error) {
	query := `SELECT e.id,
	                 e.grn_line_id,
	                 e.warehouse_id,
	                 COALESCE(w.name, ''),
	                 e.zayavka_id,
	                 COALESCE(z.general_name, ''),
	                 e.cargo_item_id,
	                 COALESCE(c.name, ''),
	                 e.exception_code,
	                 e.quantity,
	                 e.amount_usd,
	                 e.usd_cny_rate,
	                 e.amount_cny,
	                 e.status,
	                 COALESCE(e.comment, ''),
	                 COALESCE(e.created_by, 0),
	                 e.created_by_username,
	                 COALESCE(e.resolved_by, 0),
	                 COALESCE(e.resolved_by_username, ''),
	                 e.resolved_at,
	                 COALESCE(e.resolution_comment, ''),
	                 e.created_at
	          FROM warehouse_exceptions e
	          LEFT JOIN warehouses w ON w.id = e.warehouse_id
	          LEFT JOIN zayavkas z ON z.id = e.zayavka_id
	          LEFT JOIN zayavka_cargo_items c ON c.id = e.cargo_item_id
	          WHERE e.warehouse_id = $1`

	args := []any{warehouseID}
	argIndex := 2

	if filter.Status != "" {
		query += fmt.Sprintf(" AND e.status = $%d", argIndex)
		args = append(args, filter.Status)
		argIndex++
	} else if filter.OpenOnly {
		query += " AND e.status <> 'resolved'"
	}
	if filter.ExceptionCode != "" {
		query += fmt.Sprintf(" AND e.exception_code = $%d", argIndex)
		args = append(args, filter.ExceptionCode)
		argIndex++
	}
	if filter.CargoItemID > 0 {
		query += fmt.Sprintf(" AND e.cargo_item_id = $%d", argIndex)
		args = append(args, filter.CargoItemID)
		argIndex++
	}
	if filter.FromDate != "" {
		query += fmt.Sprintf(" AND e.created_at >= $%d::date", argIndex)
		args = append(args, filter.FromDate)
		argIndex++
	}
	if filter.ToDate != "" {
		query += fmt.Sprintf(" AND e.created_at < ($%d::date + INTERVAL '1 day')", argIndex)
		args = append(args, filter.ToDate)
		argIndex++
	}

	query += " ORDER BY e.created_at DESC, e.id DESC"
	if filter.Limit > 0 {
		query += fmt.Sprintf(" LIMIT $%d", argIndex)
		args = append(args, filter.Limit)
	}

	rows, err := r.store.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseException, 0)
	for rows.Next() {
		var item models.WarehouseException
		var resolvedAt sql.NullTime
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.GRNLineID,
			&item.WarehouseID,
			&item.WarehouseName,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.CargoItemID,
			&item.CargoName,
			&item.ExceptionCode,
			&item.Quantity,
			&item.AmountUSD,
			&item.UsdCnyRate,
			&item.AmountCNY,
			&item.Status,
			&item.Comment,
			&item.CreatedBy,
			&item.CreatedByUsername,
			&item.ResolvedBy,
			&item.ResolvedByUsername,
			&resolvedAt,
			&item.ResolutionComment,
			&createdAt,
		); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		if resolvedAt.Valid {
			item.ResolvedAt = resolvedAt.Time.Format(time.RFC3339)
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) ListZayavkaExceptions(
	ctx context.Context,
	zayavkaID int64,
	cargoItemID int64,
	openOnly bool,
) ([]models.WarehouseException, error) {
	query := `SELECT e.id,
	                 e.grn_line_id,
	                 e.warehouse_id,
	                 COALESCE(w.name, ''),
	                 e.zayavka_id,
	                 COALESCE(z.general_name, ''),
	                 e.cargo_item_id,
	                 COALESCE(c.name, ''),
	                 e.exception_code,
	                 e.quantity,
	                 e.amount_usd,
	                 e.usd_cny_rate,
	                 e.amount_cny,
	                 e.status,
	                 COALESCE(e.comment, ''),
	                 COALESCE(e.created_by, 0),
	                 e.created_by_username,
	                 COALESCE(e.resolved_by, 0),
	                 COALESCE(e.resolved_by_username, ''),
	                 e.resolved_at,
	                 COALESCE(e.resolution_comment, ''),
	                 e.created_at
	          FROM warehouse_exceptions e
	          LEFT JOIN warehouses w ON w.id = e.warehouse_id
	          LEFT JOIN zayavkas z ON z.id = e.zayavka_id
	          LEFT JOIN zayavka_cargo_items c ON c.id = e.cargo_item_id
	          WHERE e.zayavka_id = $1`

	args := []any{zayavkaID}
	argIndex := 2

	if cargoItemID > 0 {
		query += fmt.Sprintf(" AND e.cargo_item_id = $%d", argIndex)
		args = append(args, cargoItemID)
		argIndex++
	}
	if openOnly {
		query += " AND e.status <> 'resolved'"
	}

	query += " ORDER BY e.created_at DESC, e.id DESC"

	rows, err := r.store.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseException, 0)
	for rows.Next() {
		var item models.WarehouseException
		var resolvedAt sql.NullTime
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.GRNLineID,
			&item.WarehouseID,
			&item.WarehouseName,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.CargoItemID,
			&item.CargoName,
			&item.ExceptionCode,
			&item.Quantity,
			&item.AmountUSD,
			&item.UsdCnyRate,
			&item.AmountCNY,
			&item.Status,
			&item.Comment,
			&item.CreatedBy,
			&item.CreatedByUsername,
			&item.ResolvedBy,
			&item.ResolvedByUsername,
			&resolvedAt,
			&item.ResolutionComment,
			&createdAt,
		); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		if resolvedAt.Valid {
			item.ResolvedAt = resolvedAt.Time.Format(time.RFC3339)
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) ResolveWarehouseException(
	ctx context.Context,
	exceptionID int64,
	status string,
	resolutionComment string,
	resolvedBy int64,
) error {
	if status != models.ExceptionStatusUnderReview && status != models.ExceptionStatusResolved {
		return ErrInvalidExceptionCode
	}

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var username string
	if err := tx.QueryRowContext(
		ctx,
		`SELECT username FROM users WHERE id = $1 AND deleted_at IS NULL`,
		resolvedBy,
	).Scan(&username); err != nil {
		return err
	}

	var zayavkaID int64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT zayavka_id FROM warehouse_exceptions WHERE id = $1`,
		exceptionID,
	).Scan(&zayavkaID); err != nil {
		return err
	}

	result, err := tx.ExecContext(
		ctx,
		`UPDATE warehouse_exceptions
		 SET status = $1,
		     resolution_comment = NULLIF($2, ''),
		     resolved_by = $3,
		     resolved_by_username = $4,
		     resolved_at = NOW()
		 WHERE id = $5 AND status <> $6`,
		status,
		resolutionComment,
		resolvedBy,
		username,
		exceptionID,
		models.ExceptionStatusResolved,
	)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return sql.ErrNoRows
	}

	if status == models.ExceptionStatusResolved && zayavkaID > 0 {
		if err := r.recalculateZayavkaWorkflowStatusTx(ctx, tx, zayavkaID); err != nil {
			return err
		}
	}

	return tx.Commit()
}
