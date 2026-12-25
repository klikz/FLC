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

var ErrInvalidCargoReadyAt = errors.New("invalid cargo ready at")
var ErrZayavkaLocked = errors.New("zayavka locked after loading started")
var ErrZayavkaNotFound = errors.New("zayavka not found")
var ErrZayavkaCargoItemNotFound = errors.New("cargo item not found in zayavka")

const (
	ZayavkaStatusPending           = "pending"
	ZayavkaStatusChalaOrtildi      = "chala_ortildi"
	ZayavkaStatusToliqOrtildi      = "toliq_ortildi"
	ZayavkaStatusChalaOmborda      = "chala_omborda"
	ZayavkaStatusToliqOmborda      = "toliq_omborda"
	ZayavkaStatusChalaYoldaIchki   = "chala_yolda_ichki"
	ZayavkaStatusToliqYoldaIchki   = "toliq_yolda_ichki"
	ZayavkaStatusChalaIchkiOmborda = "chala_ichki_omborda"
	ZayavkaStatusToliqIchkiOmborda = "toliq_ichki_omborda"
)

func ensurePartnerID(ctx context.Context, tx *sql.Tx, table, name string) (int64, error) {
	var id int64
	query := "INSERT INTO " + table + " (name) VALUES ($1) " +
		"ON CONFLICT (name) DO UPDATE SET deleted_at = NULL RETURNING id"
	if err := tx.QueryRowContext(ctx, query, strings.TrimSpace(name)).Scan(&id); err != nil {
		return 0, err
	}
	return id, nil
}

func (r *Repo) CreateZayavka(ctx context.Context, request models.CreateZayavkaRequest, createdBy int64) (models.Zayavka, error) {
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.Zayavka{}, err
	}
	defer tx.Rollback()

	cargoReadyAt, err := parseCargoReadyAt(request.CargoReadyAt)
	if err != nil {
		return models.Zayavka{}, err
	}

	var zayavka models.Zayavka
	var createdAt time.Time
	volumeM3 := request.VolumeM3
	if volumeM3 <= 0 {
		volumeM3 = request.VolumeLength * request.VolumeWidth * request.VolumeHeight
	}
	if len(request.CargoItems) > 0 {
		var cargoWeight, cargoVolume float64
		for _, item := range request.CargoItems {
			cargoWeight += item.Weight
			cargoVolume += item.VolumeM3
		}
		request.Weight = cargoWeight
		volumeM3 = cargoVolume
	}
	supplierID, err := ensurePartnerID(ctx, tx, "suppliers", request.SupplierName)
	if err != nil {
		return models.Zayavka{}, err
	}
	receiverID, err := ensurePartnerID(ctx, tx, "receivers", request.ReceiverName)
	if err != nil {
		return models.Zayavka{}, err
	}

	regionExists, err := r.RegionExists(ctx, request.RegionID)
	if err != nil {
		return models.Zayavka{}, err
	}
	if !regionExists {
		return models.Zayavka{}, sql.ErrNoRows
	}

	err = tx.QueryRowContext(
		ctx,
		`INSERT INTO zayavkas (
			general_name, type, quantity, weight,
			volume_length, volume_width, volume_height, volume_m3,
			cargo_ready_at,
			supplier_id, receiver_id, region_id,
			created_by, tender_amount_usd, tender_amount_cny
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
		RETURNING id, general_name, type, quantity, weight,
			volume_length, volume_width, volume_height, volume_m3,
			cargo_ready_at,
			supplier_id, receiver_id, region_id,
			status, active, created_by, created_at`,
		request.GeneralName,
		request.Type,
		request.Quantity,
		request.Weight,
		request.VolumeLength,
		request.VolumeWidth,
		request.VolumeHeight,
		volumeM3,
		cargoReadyAt,
		supplierID,
		receiverID,
		request.RegionID,
		createdBy,
		roundMoney(request.TenderAmountUSD),
		roundMoney(request.TenderAmountCNY),
	).Scan(
		&zayavka.ID,
		&zayavka.GeneralName,
		&zayavka.Type,
		&zayavka.Quantity,
		&zayavka.Weight,
		&zayavka.VolumeLength,
		&zayavka.VolumeWidth,
		&zayavka.VolumeHeight,
		&zayavka.VolumeM3,
		&cargoReadyAt,
		&zayavka.SupplierID,
		&zayavka.ReceiverID,
		&zayavka.RegionID,
		&zayavka.Status,
		&zayavka.Active,
		&zayavka.CreatedBy,
		&createdAt,
	)
	if err != nil {
		return models.Zayavka{}, err
	}
	zayavka.CargoReadyAt = cargoReadyAt.Format(time.RFC3339)
	zayavka.CreatedAt = createdAt.Format(time.RFC3339)
	zayavka.SupplierName = strings.TrimSpace(request.SupplierName)
	zayavka.ReceiverName = strings.TrimSpace(request.ReceiverName)
	if err := tx.QueryRowContext(
		ctx,
		`SELECT name FROM regions WHERE id = $1`,
		request.RegionID,
	).Scan(&zayavka.RegionName); err != nil {
		return models.Zayavka{}, err
	}

	for index, ramNumber := range request.VehicleDocuments {
		ramNumber = strings.TrimSpace(ramNumber)
		if ramNumber == "" {
			continue
		}
		if _, err := tx.ExecContext(
			ctx,
			`INSERT INTO zayavka_vehicle_documents (zayavka_id, ram_number, sort_order)
			 VALUES ($1, $2, $3)`,
			zayavka.ID,
			ramNumber,
			index,
		); err != nil {
			if strings.Contains(err.Error(), "measurement_unit_id") || strings.Contains(err.Error(), "zayavka_cargo_items_measurement_unit_id_fkey") {
				return models.Zayavka{}, sql.ErrNoRows
			}
			return models.Zayavka{}, err
		}
	}

	for index, item := range request.CargoItems {
		if _, err := tx.ExecContext(
			ctx,
			`INSERT INTO zayavka_cargo_items (
				zayavka_id, name, model, quantity, weight, volume_m3, measurement_unit_id, batch, sort_order
			) VALUES ($1, $2, NULLIF($3, ''), $4, $5, $6, $7, NULLIF($8, ''), $9)`,
			zayavka.ID,
			strings.TrimSpace(item.Name),
			strings.TrimSpace(item.Model),
			item.Quantity,
			item.Weight,
			item.VolumeM3,
			item.MeasurementUnitID,
			strings.TrimSpace(item.Batch),
			index,
		); err != nil {
			return models.Zayavka{}, err
		}
	}

	if err := tx.Commit(); err != nil {
		return models.Zayavka{}, err
	}

	if err := r.RecalculateZayavkaWorkflowStatus(ctx, zayavka.ID); err != nil {
		return models.Zayavka{}, err
	}

	refreshed, err := r.GetZayavkaByID(ctx, zayavka.ID)
	if err != nil {
		return zayavka, nil
	}
	return refreshed, nil
}

func (r *Repo) zayavkaHasShippedCargoTx(ctx context.Context, tx *sql.Tx, zayavkaID int64) (bool, error) {
	var exists bool
	err := tx.QueryRowContext(ctx,
		`SELECT EXISTS(
			SELECT 1
			FROM zayavka_cargo_items c
			JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
			WHERE c.zayavka_id = $1 AND tci.shipped_quantity > 0
		)`, zayavkaID,
	).Scan(&exists)
	return exists, err
}

func (r *Repo) UpdateZayavka(ctx context.Context, id int64, request models.CreateZayavkaRequest) (models.Zayavka, error) {
	if id <= 0 {
		return models.Zayavka{}, ErrZayavkaNotFound
	}
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.Zayavka{}, err
	}
	defer tx.Rollback()

	var exists bool
	if err := tx.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM zayavkas WHERE id = $1)`, id).Scan(&exists); err != nil {
		return models.Zayavka{}, err
	}
	if !exists {
		return models.Zayavka{}, ErrZayavkaNotFound
	}
	locked, err := r.zayavkaHasShippedCargoTx(ctx, tx, id)
	if err != nil {
		return models.Zayavka{}, err
	}
	if locked {
		return models.Zayavka{}, ErrZayavkaLocked
	}

	cargoReadyAt, err := parseCargoReadyAt(request.CargoReadyAt)
	if err != nil {
		return models.Zayavka{}, err
	}
	volumeM3 := request.VolumeM3
	if volumeM3 <= 0 {
		volumeM3 = request.VolumeLength * request.VolumeWidth * request.VolumeHeight
	}
	if len(request.CargoItems) > 0 {
		var cargoWeight, cargoVolume float64
		for _, item := range request.CargoItems {
			cargoWeight += item.Weight
			cargoVolume += item.VolumeM3
		}
		request.Weight = cargoWeight
		volumeM3 = cargoVolume
	}
	supplierID, err := ensurePartnerID(ctx, tx, "suppliers", request.SupplierName)
	if err != nil {
		return models.Zayavka{}, err
	}
	receiverID, err := ensurePartnerID(ctx, tx, "receivers", request.ReceiverName)
	if err != nil {
		return models.Zayavka{}, err
	}
	regionExists, err := r.RegionExists(ctx, request.RegionID)
	if err != nil {
		return models.Zayavka{}, err
	}
	if !regionExists {
		return models.Zayavka{}, sql.ErrNoRows
	}

	if _, err := tx.ExecContext(ctx,
		`UPDATE zayavkas SET
			general_name = $2, type = $3, quantity = $4, weight = $5,
			volume_length = $6, volume_width = $7, volume_height = $8, volume_m3 = $9,
			cargo_ready_at = $10, supplier_id = $11, receiver_id = $12, region_id = $13,
			tender_amount_usd = $14, tender_amount_cny = $15
		 WHERE id = $1`,
		id,
		request.GeneralName, request.Type, request.Quantity, request.Weight,
		request.VolumeLength, request.VolumeWidth, request.VolumeHeight, volumeM3,
		cargoReadyAt, supplierID, receiverID, request.RegionID,
		roundMoney(request.TenderAmountUSD), roundMoney(request.TenderAmountCNY),
	); err != nil {
		return models.Zayavka{}, err
	}

	keepIDs := make([]int64, 0, len(request.CargoItems))
	for index, item := range request.CargoItems {
		name := strings.TrimSpace(item.Name)
		model := strings.TrimSpace(item.Model)
		batch := strings.TrimSpace(item.Batch)
		if item.ID > 0 {
			res, err := tx.ExecContext(ctx,
				`UPDATE zayavka_cargo_items SET
					name = $2, model = NULLIF($3, ''), quantity = $4, weight = $5,
					volume_m3 = $6, measurement_unit_id = $7, batch = NULLIF($8, ''), sort_order = $9
				 WHERE id = $1 AND zayavka_id = $10`,
				item.ID, name, model, item.Quantity, item.Weight,
				item.VolumeM3, item.MeasurementUnitID, batch, index, id,
			)
			if err != nil {
				return models.Zayavka{}, err
			}
			affected, _ := res.RowsAffected()
			if affected == 0 {
				return models.Zayavka{}, ErrZayavkaNotFound
			}
			keepIDs = append(keepIDs, item.ID)
			continue
		}
		var newID int64
		if err := tx.QueryRowContext(ctx,
			`INSERT INTO zayavka_cargo_items (
				zayavka_id, name, model, quantity, weight, volume_m3, measurement_unit_id, batch, sort_order
			) VALUES ($1, $2, NULLIF($3, ''), $4, $5, $6, $7, NULLIF($8, ''), $9)
			 RETURNING id`,
			id, name, model, item.Quantity, item.Weight, item.VolumeM3, item.MeasurementUnitID, batch, index,
		).Scan(&newID); err != nil {
			return models.Zayavka{}, err
		}
		keepIDs = append(keepIDs, newID)
	}

	if len(keepIDs) == 0 {
		if _, err := tx.ExecContext(ctx, `DELETE FROM zayavka_cargo_items WHERE zayavka_id = $1`, id); err != nil {
			return models.Zayavka{}, err
		}
	} else {
		args := make([]any, 0, len(keepIDs)+1)
		args = append(args, id)
		ph := make([]string, 0, len(keepIDs))
		for i, cargoID := range keepIDs {
			ph = append(ph, fmt.Sprintf("$%d", i+2))
			args = append(args, cargoID)
		}
		if _, err := tx.ExecContext(ctx,
			`DELETE FROM zayavka_cargo_items
			 WHERE zayavka_id = $1 AND id NOT IN (`+strings.Join(ph, ",")+`)`,
			args...,
		); err != nil {
			return models.Zayavka{}, err
		}
	}

	if err := tx.Commit(); err != nil {
		return models.Zayavka{}, err
	}
	if err := r.RecalculateZayavkaWorkflowStatus(ctx, id); err != nil {
		return models.Zayavka{}, err
	}
	return r.GetZayavkaByID(ctx, id)
}

// UpdateZayavkaCargoNames — yuk ortilgandan keyin faqat nom/model/izoh tahrirlash.
// Mavjud qatorlarda quantity/weight/volume_m3/measurement_unit_id o'zgarmaydi (istalgan qiymat yuborilsa ham e'tiborga olinmaydi),
// yangi qatorlar (ID=0) to'liq maydonlar bilan qo'shiladi, o'chirish taqiqlanadi.
func (r *Repo) UpdateZayavkaCargoNames(ctx context.Context, id int64, items []models.ZayavkaCargoItemInput) (models.Zayavka, error) {
	if id <= 0 || len(items) == 0 {
		return models.Zayavka{}, ErrZayavkaNotFound
	}
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.Zayavka{}, err
	}
	defer tx.Rollback()

	var exists bool
	if err := tx.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM zayavkas WHERE id = $1)`, id).Scan(&exists); err != nil {
		return models.Zayavka{}, err
	}
	if !exists {
		return models.Zayavka{}, ErrZayavkaNotFound
	}

	nextSort, err := r.zayavkaCargoNextSortTx(ctx, tx, id)
	if err != nil {
		return models.Zayavka{}, err
	}
	for _, item := range items {
		name := strings.TrimSpace(item.Name)
		model := strings.TrimSpace(item.Model)
		batch := strings.TrimSpace(item.Batch)
		if name == "" {
			return models.Zayavka{}, ErrZayavkaNotFound
		}
		if item.ID > 0 {
			res, err := tx.ExecContext(ctx,
				`UPDATE zayavka_cargo_items SET
					name = $2, model = NULLIF($3, ''), batch = NULLIF($4, '')
				 WHERE id = $1 AND zayavka_id = $5`,
				item.ID, name, model, batch, id,
			)
			if err != nil {
				return models.Zayavka{}, err
			}
			affected, _ := res.RowsAffected()
			if affected == 0 {
				return models.Zayavka{}, ErrZayavkaCargoItemNotFound
			}
			continue
		}
		if _, err := tx.ExecContext(ctx,
			`INSERT INTO zayavka_cargo_items (
				zayavka_id, name, model, quantity, weight, volume_m3, measurement_unit_id, batch, sort_order
			) VALUES ($1, $2, NULLIF($3, ''), $4, $5, $6, $7, NULLIF($8, ''), $9)`,
			id, name, model, item.Quantity, item.Weight,
			item.VolumeM3, item.MeasurementUnitID, batch, nextSort,
		); err != nil {
			return models.Zayavka{}, err
		}
		nextSort++
	}

	if _, err := tx.ExecContext(ctx,
		`UPDATE zayavkas SET
			quantity = (SELECT COALESCE(ROUND(SUM(quantity))::bigint, 0) FROM zayavka_cargo_items WHERE zayavka_id = $1),
			weight = (SELECT COALESCE(SUM(weight), 0) FROM zayavka_cargo_items WHERE zayavka_id = $1),
			volume_m3 = (SELECT COALESCE(SUM(volume_m3), 0) FROM zayavka_cargo_items WHERE zayavka_id = $1)
		 WHERE id = $1`,
		id,
	); err != nil {
		return models.Zayavka{}, err
	}

	if err := tx.Commit(); err != nil {
		return models.Zayavka{}, err
	}
	return r.GetZayavkaByID(ctx, id)
}

func (r *Repo) zayavkaCargoNextSortTx(ctx context.Context, tx *sql.Tx, zayavkaID int64) (int, error) {
	var next int
	err := tx.QueryRowContext(ctx,
		`SELECT COALESCE(MAX(sort_order), -1) + 1 FROM zayavka_cargo_items WHERE zayavka_id = $1`,
		zayavkaID,
	).Scan(&next)
	return next, err
}

func parseCargoReadyAt(raw string) (time.Time, error) {
	value := strings.TrimSpace(raw)
	if value == "" {
		return time.Time{}, ErrInvalidCargoReadyAt
	}
	layouts := []string{
		time.RFC3339,
		"2006-01-02T15:04:05",
		"2006-01-02T15:04",
		"2006-01-02 15:04:05",
		"2006-01-02 15:04",
		"2006-01-02",
	}
	for _, layout := range layouts {
		if parsed, err := time.ParseInLocation(layout, value, time.Local); err == nil {
			return parsed, nil
		}
	}
	return time.Time{}, ErrInvalidCargoReadyAt
}

func (r *Repo) ZayavkaExists(ctx context.Context, id int64) (bool, error) {
	var exists bool
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT EXISTS (SELECT 1 FROM zayavkas WHERE id = $1)`,
		id,
	).Scan(&exists)
	return exists, err
}

func (r *Repo) ListActiveZayavkas(ctx context.Context) ([]models.Zayavka, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT z.id, z.general_name, z.type, z.quantity, z.weight,
		        z.volume_length, z.volume_width, z.volume_height, z.volume_m3,
		        z.cargo_ready_at,
		        COALESCE(z.supplier_id, 0), COALESCE(s.name, ''),
		        COALESCE(z.receiver_id, 0), COALESCE(rcv.name, ''),
		        COALESCE(z.region_id, 0), COALESCE(rg.name, ''),
		        z.status, COALESCE(st.name, z.status), COALESCE(st.color, '#9a9a9a'),
		        COALESCE(st.load_rule, ''),
		        COALESCE((
		            SELECT SUM(tci.shipped_quantity)
		            FROM zayavka_cargo_items c
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT COUNT(*)::INT
		            FROM zayavka_cargo_items c
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT COUNT(DISTINCT c.id)::INT
		            FROM zayavka_cargo_items c
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id AND tci.shipped_quantity > 0
		        ), 0),
		        COALESCE((
		            SELECT COUNT(DISTINCT c.id)::INT
		            FROM zayavka_cargo_items c
		            INNER JOIN warehouse_kirim_items k ON k.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id AND k.accepted_quantity > 0
		        ), 0),
		        COALESCE((
		            SELECT SUM(c.quantity)
		            FROM zayavka_cargo_items c
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(tci.shipped_quantity)
		            FROM zayavka_cargo_items c
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(k.accepted_quantity)
		            FROM zayavka_cargo_items c
		            INNER JOIN warehouse_kirim_items k ON k.cargo_item_id = c.id
		            INNER JOIN warehouses w ON w.id = k.warehouse_id AND w.warehouse_type = 'tashqi'
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0))
		            FROM warehouse_transfer_lines tl
		            WHERE tl.zayavka_id = z.id AND tl.is_complete = FALSE
		        ), 0),
		        COALESCE((
		            SELECT SUM(tl.accepted_quantity)
		            FROM warehouse_transfer_lines tl
		            WHERE tl.zayavka_id = z.id
		        ), 0),
		        EXISTS (
		            SELECT 1
		            FROM warehouse_exceptions e
		            WHERE e.zayavka_id = z.id AND e.status <> 'resolved'
		        ),
		        z.active, z.created_by, z.created_at
		 FROM zayavkas z
		 LEFT JOIN suppliers s ON s.id = z.supplier_id
		 LEFT JOIN receivers rcv ON rcv.id = z.receiver_id
		 LEFT JOIN regions rg ON rg.id = z.region_id
		 LEFT JOIN zayavka_statuses st ON st.code = z.status AND st.deleted_at IS NULL
		 WHERE active = TRUE
		 ORDER BY id DESC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.Zayavka, 0)
	for rows.Next() {
		var item models.Zayavka
		var createdAt time.Time
		var cargoReadyAt sql.NullTime
		if err := rows.Scan(
			&item.ID,
			&item.GeneralName,
			&item.Type,
			&item.Quantity,
			&item.Weight,
			&item.VolumeLength,
			&item.VolumeWidth,
			&item.VolumeHeight,
			&item.VolumeM3,
			&cargoReadyAt,
			&item.SupplierID,
			&item.SupplierName,
			&item.ReceiverID,
			&item.ReceiverName,
			&item.RegionID,
			&item.RegionName,
			&item.Status,
			&item.StatusName,
			&item.StatusColor,
			&item.StatusLoadRule,
			&item.LoadedQuantity,
			&item.TotalCargoItems,
			&item.LoadedCargoItems,
			&item.AcceptedCargoItems,
			&item.PlannedCargoQuantity,
			&item.ShippedCargoQuantity,
			&item.AcceptedCargoQuantity,
			&item.InTransitIchkiQuantity,
			&item.AcceptedIchkiQuantity,
			&item.HasOpenException,
			&item.Active,
			&item.CreatedBy,
			&createdAt,
		); err != nil {
			return nil, err
		}
		resolveZayavkaVolumeM3(&item)
		if cargoReadyAt.Valid {
			item.CargoReadyAt = cargoReadyAt.Time.Format(time.RFC3339)
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) ListZayavkasForTracking(ctx context.Context) ([]models.Zayavka, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT z.id, z.general_name, z.type, z.quantity, z.weight,
		        z.volume_length, z.volume_width, z.volume_height, z.volume_m3,
		        z.cargo_ready_at,
		        COALESCE(z.supplier_id, 0), COALESCE(s.name, ''),
		        COALESCE(z.receiver_id, 0), COALESCE(rcv.name, ''),
		        COALESCE(z.region_id, 0), COALESCE(rg.name, ''),
		        z.status, COALESCE(st.name, z.status), COALESCE(st.color, '#9a9a9a'),
		        COALESCE(st.load_rule, ''),
		        COALESCE((
		            SELECT SUM(tci.shipped_quantity)
		            FROM zayavka_cargo_items c
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT COUNT(*)::INT
		            FROM zayavka_cargo_items c
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT COUNT(DISTINCT c.id)::INT
		            FROM zayavka_cargo_items c
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id AND tci.shipped_quantity > 0
		        ), 0),
		        COALESCE((
		            SELECT COUNT(DISTINCT c.id)::INT
		            FROM zayavka_cargo_items c
		            INNER JOIN warehouse_kirim_items k ON k.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id AND k.accepted_quantity > 0
		        ), 0),
		        COALESCE((
		            SELECT SUM(c.quantity)
		            FROM zayavka_cargo_items c
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(tci.shipped_quantity)
		            FROM zayavka_cargo_items c
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(k.accepted_quantity)
		            FROM zayavka_cargo_items c
		            INNER JOIN warehouse_kirim_items k ON k.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        z.active, z.created_by, z.created_at
		 FROM zayavkas z
		 LEFT JOIN suppliers s ON s.id = z.supplier_id
		 LEFT JOIN receivers rcv ON rcv.id = z.receiver_id
		 LEFT JOIN regions rg ON rg.id = z.region_id
		 LEFT JOIN zayavka_statuses st ON st.code = z.status AND st.deleted_at IS NULL
		 WHERE z.active = TRUE
		   AND EXISTS (
		       SELECT 1
		       FROM zayavka_cargo_items c
		       WHERE c.zayavka_id = z.id
		         AND COALESCE((
		             SELECT SUM(tci.shipped_quantity)
		             FROM tracking_cargo_items tci
		             WHERE tci.cargo_item_id = c.id
		         ), 0) < c.quantity
		   )
		 ORDER BY z.id DESC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.Zayavka, 0)
	for rows.Next() {
		var item models.Zayavka
		var createdAt time.Time
		var cargoReadyAt sql.NullTime
		if err := rows.Scan(
			&item.ID,
			&item.GeneralName,
			&item.Type,
			&item.Quantity,
			&item.Weight,
			&item.VolumeLength,
			&item.VolumeWidth,
			&item.VolumeHeight,
			&item.VolumeM3,
			&cargoReadyAt,
			&item.SupplierID,
			&item.SupplierName,
			&item.ReceiverID,
			&item.ReceiverName,
			&item.RegionID,
			&item.RegionName,
			&item.Status,
			&item.StatusName,
			&item.StatusColor,
			&item.StatusLoadRule,
			&item.LoadedQuantity,
			&item.TotalCargoItems,
			&item.LoadedCargoItems,
			&item.AcceptedCargoItems,
			&item.PlannedCargoQuantity,
			&item.ShippedCargoQuantity,
			&item.AcceptedCargoQuantity,
			&item.Active,
			&item.CreatedBy,
			&createdAt,
		); err != nil {
			return nil, err
		}
		resolveZayavkaVolumeM3(&item)
		if cargoReadyAt.Valid {
			item.CargoReadyAt = cargoReadyAt.Time.Format(time.RFC3339)
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) GetZayavkaByID(ctx context.Context, id int64) (models.Zayavka, error) {
	var item models.Zayavka
	var createdAt time.Time
	var loadingStarted sql.NullTime
	var loadingCompleted sql.NullTime
	var cargoReadyAt sql.NullTime
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT z.id, z.general_name, z.type, z.quantity, z.weight,
		        z.volume_length, z.volume_width, z.volume_height, z.volume_m3,
		        z.cargo_ready_at,
		        COALESCE(z.supplier_id, 0), COALESCE(s.name, ''),
		        COALESCE(z.receiver_id, 0), COALESCE(rcv.name, ''),
		        COALESCE(z.region_id, 0), COALESCE(rg.name, ''),
		        z.status, COALESCE(st.name, z.status), COALESCE(st.color, '#9a9a9a'),
		        COALESCE(st.load_rule, ''),
		        COALESCE((
		            SELECT SUM(c.quantity)
		            FROM zayavka_cargo_items c
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(c.quantity)
		            FROM zayavka_cargo_items c
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(tci.shipped_quantity)
		            FROM zayavka_cargo_items c
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(k.accepted_quantity)
		            FROM zayavka_cargo_items c
		            INNER JOIN warehouse_kirim_items k ON k.cargo_item_id = c.id
		            INNER JOIN warehouses w ON w.id = k.warehouse_id AND w.warehouse_type = 'tashqi'
		            WHERE c.zayavka_id = z.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0))
		            FROM warehouse_transfer_lines tl
		            WHERE tl.zayavka_id = z.id AND tl.is_complete = FALSE
		        ), 0),
		        COALESCE((
		            SELECT SUM(tl.accepted_quantity)
		            FROM warehouse_transfer_lines tl
		            WHERE tl.zayavka_id = z.id
		        ), 0),
		        (
		            SELECT MIN(t.loading_date)
		            FROM trackings t
		            WHERE t.zayavka_id = z.id
		        ),
		        CASE
		            WHEN z.status IN ('toliq_ortildi', 'chala_omborda', 'toliq_omborda',
		                              'chala_yolda_ichki', 'toliq_yolda_ichki',
		                              'chala_ichki_omborda', 'toliq_ichki_omborda') THEN (
		                SELECT MAX(t.loading_date)
		                FROM trackings t
		                WHERE t.zayavka_id = z.id
		            )
		            ELSE NULL
		        END,
		        z.active, z.created_by, z.created_at,
		        z.tender_amount_usd, z.tender_amount_cny
		 FROM zayavkas z
		 LEFT JOIN suppliers s ON s.id = z.supplier_id
		 LEFT JOIN receivers rcv ON rcv.id = z.receiver_id
		 LEFT JOIN regions rg ON rg.id = z.region_id
		 LEFT JOIN zayavka_statuses st ON st.code = z.status AND st.deleted_at IS NULL
		 WHERE z.id = $1`,
		id,
	).Scan(
		&item.ID,
		&item.GeneralName,
		&item.Type,
		&item.Quantity,
		&item.Weight,
		&item.VolumeLength,
		&item.VolumeWidth,
		&item.VolumeHeight,
		&item.VolumeM3,
		&cargoReadyAt,
		&item.SupplierID,
		&item.SupplierName,
		&item.ReceiverID,
		&item.ReceiverName,
		&item.RegionID,
		&item.RegionName,
		&item.Status,
		&item.StatusName,
		&item.StatusColor,
		&item.StatusLoadRule,
		&item.LoadedQuantity,
		&item.PlannedCargoQuantity,
		&item.ShippedCargoQuantity,
		&item.AcceptedCargoQuantity,
		&item.InTransitIchkiQuantity,
		&item.AcceptedIchkiQuantity,
		&loadingStarted,
		&loadingCompleted,
		&item.Active,
		&item.CreatedBy,
		&createdAt,
		&item.TenderAmountUSD,
		&item.TenderAmountCNY,
	)
	if err != nil {
		return item, err
	}
	resolveZayavkaVolumeM3(&item)
	item.CreatedAt = createdAt.Format(time.RFC3339)
	if cargoReadyAt.Valid {
		item.CargoReadyAt = cargoReadyAt.Time.Format(time.RFC3339)
	}
	if loadingStarted.Valid {
		item.LoadingStartedAt = loadingStarted.Time.Format("2006-01-02")
	}
	if loadingCompleted.Valid {
		item.LoadingCompletedAt = loadingCompleted.Time.Format("2006-01-02")
	}
	return item, nil
}

func resolveZayavkaVolumeM3(item *models.Zayavka) {
	if item.VolumeM3 <= 0 {
		item.VolumeM3 = item.VolumeLength * item.VolumeWidth * item.VolumeHeight
	}
}

func (r *Repo) GetZayavkaVehicleDocuments(ctx context.Context, zayavkaID int64) ([]models.ZayavkaVehicleDocument, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT id, ram_number
		 FROM zayavka_vehicle_documents
		 WHERE zayavka_id = $1
		 ORDER BY sort_order, id`,
		zayavkaID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.ZayavkaVehicleDocument, 0)
	for rows.Next() {
		var item models.ZayavkaVehicleDocument
		if err := rows.Scan(&item.ID, &item.RamNumber); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) GetZayavkaCargoItems(ctx context.Context, zayavkaID int64) ([]models.ZayavkaCargoItem, error) {
	return r.getZayavkaCargoItems(ctx, zayavkaID, 0)
}

func (r *Repo) getZayavkaCargoItems(
	ctx context.Context,
	zayavkaID int64,
	cargoItemID int64,
) ([]models.ZayavkaCargoItem, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT c.id,
		        c.name,
		        COALESCE(c.model, ''),
		        c.quantity,
		        c.weight,
		        c.volume_m3,
		        c.measurement_unit_id,
		        COALESCE(mu.short_name, mu.name, ''),
		        COALESCE(c.batch, ''),
		        COALESCE(t.id, 0),
		        COALESCE(t.car_number, ''),
		        COALESCE(to_char(t.loading_date, 'YYYY-MM-DD'), ''),
		        EXISTS (
		            SELECT 1
		            FROM warehouse_exceptions e
		            WHERE e.cargo_item_id = c.id AND e.status <> 'resolved'
		        ),
		        COALESCE((
		            SELECT string_agg(DISTINCT e.exception_code, ',')
		            FROM warehouse_exceptions e
		            WHERE e.cargo_item_id = c.id AND e.status <> 'resolved'
		        ), ''),
		        CASE
		            WHEN EXISTS (
		                SELECT 1 FROM warehouse_balance_items b
		                JOIN warehouses w ON w.id = b.warehouse_id
		                WHERE b.cargo_item_id = c.id
		                  AND w.warehouse_type = 'ichki'
		                  AND b.status = 'omborda'
		                  AND b.quantity > 0
		            ) THEN 'ichki_omborda'
		            WHEN EXISTS (
		                SELECT 1 FROM warehouse_balance_items b
		                WHERE b.cargo_item_id = c.id
		                  AND b.status = 'yolda_ichki'
		                  AND b.quantity > 0
		            ) THEN 'yolda_ichki'
		            WHEN EXISTS (
		                SELECT 1 FROM warehouse_balance_items b
		                JOIN warehouses w ON w.id = b.warehouse_id
		                WHERE b.cargo_item_id = c.id
		                  AND w.warehouse_type = 'tashqi'
		                  AND b.status = 'omborda'
		                  AND b.quantity > 0
		            ) THEN 'tashqi_omborda'
		            WHEN EXISTS (
		                SELECT 1 FROM warehouse_kirim_items k
		                WHERE k.cargo_item_id = c.id AND k.accepted_quantity > 0
		            ) THEN 'tashqi_omborda'
		            WHEN t.id IS NOT NULL THEN 'ortilgan'
		            ELSE 'pending'
		        END,
		        COALESCE((
		            SELECT b.warehouse_id
		            FROM warehouse_balance_items b
		            JOIN warehouses w ON w.id = b.warehouse_id
		            WHERE b.cargo_item_id = c.id AND b.quantity > 0 AND b.status IN ('omborda', 'yolda_ichki')
		            ORDER BY
		                CASE w.warehouse_type WHEN 'ichki' THEN 0 ELSE 1 END,
		                CASE b.status WHEN 'yolda_ichki' THEN 0 WHEN 'omborda' THEN 1 ELSE 2 END,
		                b.id DESC
		            LIMIT 1
		        ), COALESCE(t.warehouse_id, 0)),
		        COALESCE((
		            SELECT w.name
		            FROM warehouse_balance_items b
		            JOIN warehouses w ON w.id = b.warehouse_id
		            WHERE b.cargo_item_id = c.id AND b.quantity > 0 AND b.status IN ('omborda', 'yolda_ichki')
		            ORDER BY
		                CASE w.warehouse_type WHEN 'ichki' THEN 0 ELSE 1 END,
		                CASE b.status WHEN 'yolda_ichki' THEN 0 WHEN 'omborda' THEN 1 ELSE 2 END,
		                b.id DESC
		            LIMIT 1
		        ), COALESCE(tw.name, '')),
		        COALESCE((
		            SELECT w.warehouse_type
		            FROM warehouse_balance_items b
		            JOIN warehouses w ON w.id = b.warehouse_id
		            WHERE b.cargo_item_id = c.id AND b.quantity > 0 AND b.status IN ('omborda', 'yolda_ichki')
		            ORDER BY
		                CASE w.warehouse_type WHEN 'ichki' THEN 0 ELSE 1 END,
		                CASE b.status WHEN 'yolda_ichki' THEN 0 WHEN 'omborda' THEN 1 ELSE 2 END,
		                b.id DESC
		            LIMIT 1
		        ), COALESCE(tw.warehouse_type, '')),
		        COALESCE((
		            SELECT w.name
		            FROM warehouse_balance_items b
		            JOIN warehouses w ON w.id = b.warehouse_id
		            WHERE b.cargo_item_id = c.id
		              AND w.warehouse_type = 'tashqi'
		              AND b.quantity > 0
		            ORDER BY b.id DESC
		            LIMIT 1
		        ), COALESCE(tw.name, '')),
		        c.quantity,
		        COALESCE((
		            SELECT SUM(k.accepted_quantity)
		            FROM warehouse_kirim_items k
		            JOIN warehouses w ON w.id = k.warehouse_id
		            WHERE k.cargo_item_id = c.id
		              AND w.warehouse_type = 'tashqi'
		        ), 0),
		        COALESCE((
		            SELECT w.name
		            FROM warehouse_balance_items b
		            JOIN warehouses w ON w.id = b.warehouse_id
		            WHERE b.cargo_item_id = c.id
		              AND w.warehouse_type = 'ichki'
		              AND b.quantity > 0
		            ORDER BY b.id DESC
		            LIMIT 1
		        ), COALESCE((
		            SELECT tw2.name
		            FROM warehouse_transfer_lines tl
		            JOIN warehouse_transfers tr ON tr.id = tl.transfer_id
		            JOIN warehouses tw2 ON tw2.id = tr.to_warehouse_id
		            WHERE tl.cargo_item_id = c.id
		            ORDER BY tl.id DESC
		            LIMIT 1
		        ), '')),
		        COALESCE((
		            SELECT SUM(tl.shipped_quantity)
		            FROM warehouse_transfer_lines tl
		            WHERE tl.cargo_item_id = c.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(tl.accepted_quantity)
		            FROM warehouse_transfer_lines tl
		            WHERE tl.cargo_item_id = c.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(tci_sum.shipped_quantity)
		            FROM tracking_cargo_items tci_sum
		            WHERE tci_sum.cargo_item_id = c.id
		        ), 0),
		        GREATEST(c.quantity - COALESCE((
		            SELECT SUM(tci_sum.shipped_quantity)
		            FROM tracking_cargo_items tci_sum
		            WHERE tci_sum.cargo_item_id = c.id
		        ), 0), 0)
		 FROM zayavka_cargo_items c
		 LEFT JOIN measurement_units mu ON mu.id = c.measurement_unit_id
		 LEFT JOIN LATERAL (
		     SELECT tr.id, tr.car_number, tr.loading_date, tr.warehouse_id
		     FROM tracking_cargo_items tci
		     JOIN trackings tr ON tr.id = tci.tracking_id
		     WHERE tci.cargo_item_id = c.id
		       AND tci.shipped_quantity > 0
		     ORDER BY tr.id DESC
		     LIMIT 1
		 ) t ON TRUE
		 LEFT JOIN warehouses tw ON tw.id = t.warehouse_id
		 WHERE c.zayavka_id = $1
		   AND ($2 = 0 OR c.id = $2)
		 ORDER BY c.sort_order, c.id`,
		zayavkaID,
		cargoItemID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.ZayavkaCargoItem, 0)
	for rows.Next() {
		var item models.ZayavkaCargoItem
		if err := rows.Scan(
			&item.ID,
			&item.Name,
			&item.Model,
			&item.Quantity,
			&item.Weight,
			&item.VolumeM3,
			&item.MeasurementUnitID,
			&item.MeasurementUnit,
			&item.Batch,
			&item.LoadedTrackingID,
			&item.CarNumber,
			&item.LoadingDate,
			&item.HasOpenException,
			&item.OpenExceptionCodes,
			&item.LocationStatus,
			&item.WarehouseID,
			&item.WarehouseName,
			&item.WarehouseType,
			&item.TashqiWarehouseName,
			&item.TashqiRequiredQty,
			&item.TashqiActualQty,
			&item.IchkiWarehouseName,
			&item.IchkiRequiredQty,
			&item.IchkiActualQty,
			&item.ShippedQuantity,
			&item.RemainingQuantity,
		); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) GetZayavkaCargoItemDetail(
	ctx context.Context,
	zayavkaID int64,
	cargoItemID int64,
) (models.ZayavkaCargoItemDetail, error) {
	var empty models.ZayavkaCargoItemDetail

	cargoItems, err := r.getZayavkaCargoItems(ctx, zayavkaID, cargoItemID)
	if err != nil {
		return empty, err
	}
	var cargo *models.ZayavkaCargoItem
	for i := range cargoItems {
		if cargoItems[i].ID == cargoItemID {
			cargo = &cargoItems[i]
			break
		}
	}
	if cargo == nil {
		return empty, sql.ErrNoRows
	}

	detail := models.ZayavkaCargoItemDetail{
		CargoItem:  *cargo,
		Exceptions: make([]models.WarehouseException, 0),
	}

	exceptions, err := r.ListZayavkaExceptions(ctx, zayavkaID, cargoItemID, false)
	if err != nil {
		return empty, err
	}
	detail.Exceptions = exceptions

	if cargo.LoadedTrackingID > 0 {
		var tracking models.ZayavkaCargoTrackingDetail
		var loadingDate sql.NullTime
		err = r.store.db.QueryRowContext(
			ctx,
			`SELECT t.id,
			        COALESCE(t.car_number, ''),
			        t.loading_date,
			        COALESCE(t.agent_id, 0),
			        COALESCE(a.name, ''),
			        COALESCE(t.warehouse_id, 0),
			        COALESCE(w.name, ''),
			        COALESCE(tci.shipped_quantity, 0),
			        COALESCE(tci.load_status, '')
			 FROM trackings t
			 LEFT JOIN agents a ON a.id = t.agent_id
			 LEFT JOIN warehouses w ON w.id = t.warehouse_id
			 LEFT JOIN tracking_cargo_items tci
			   ON tci.tracking_id = t.id AND tci.cargo_item_id = $2
			 WHERE t.id = $1`,
			cargo.LoadedTrackingID,
			cargoItemID,
		).Scan(
			&tracking.ID,
			&tracking.CarNumber,
			&loadingDate,
			&tracking.AgentID,
			&tracking.AgentName,
			&tracking.WarehouseID,
			&tracking.WarehouseName,
			&tracking.ShippedQuantity,
			&tracking.LoadStatus,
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

	tashqi, err := r.loadCargoWarehouseDetail(ctx, cargoItemID, models.WarehouseTypeTashqi)
	if err != nil {
		return empty, err
	}
	detail.Tashqi = tashqi

	ichki, err := r.loadCargoWarehouseDetail(ctx, cargoItemID, models.WarehouseTypeIchki)
	if err != nil {
		return empty, err
	}
	detail.Ichki = ichki

	return detail, nil
}

func (r *Repo) loadCargoWarehouseDetail(
	ctx context.Context,
	cargoItemID int64,
	warehouseType string,
) (*models.ZayavkaCargoWarehouseDetail, error) {
	var warehouseID int64
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT w.id
		 FROM warehouses w
		 WHERE w.warehouse_type = $1
		   AND w.deleted_at IS NULL
		   AND (
		       EXISTS (
		           SELECT 1 FROM warehouse_balance_items b
		           WHERE b.warehouse_id = w.id AND b.cargo_item_id = $2
		       )
		       OR EXISTS (
		           SELECT 1 FROM warehouse_kirim_items k
		           WHERE k.warehouse_id = w.id AND k.cargo_item_id = $2
		       )
		       OR EXISTS (
		           SELECT 1
		           FROM warehouse_transfer_lines tl
		           JOIN warehouse_transfers t ON t.id = tl.transfer_id
		           WHERE tl.cargo_item_id = $2
		             AND (t.from_warehouse_id = w.id OR t.to_warehouse_id = w.id)
		       )
		       OR EXISTS (
		           SELECT 1 FROM warehouse_exceptions e
		           WHERE e.warehouse_id = w.id AND e.cargo_item_id = $2
		       )
		   )
		 ORDER BY w.id
		 LIMIT 1`,
		warehouseType,
		cargoItemID,
	).Scan(&warehouseID)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	warehouse, err := r.GetWarehouseByID(ctx, warehouseID)
	if err != nil {
		return nil, err
	}

	section := &models.ZayavkaCargoWarehouseDetail{
		Warehouse:    warehouse,
		KirimHistory: make([]models.WarehouseKirimHistoryItem, 0),
		Exceptions:   make([]models.WarehouseException, 0),
		Transfers:    make([]models.BalanceTransferHistoryItem, 0),
	}

	var balance models.WarehouseBalanceItem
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
		            SELECT 1 FROM warehouse_exceptions e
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
		 WHERE b.warehouse_id = $1 AND b.cargo_item_id = $2
		 ORDER BY b.id DESC
		 LIMIT 1`,
		warehouseID,
		cargoItemID,
	).Scan(
		&balance.ID,
		&balance.CargoItemID,
		&balance.Name,
		&balance.Model,
		&balance.Quantity,
		&balance.ShippedQuantity,
		&balance.AcceptedQuantity,
		&balance.AvailableQuantity,
		&balance.InTransitQuantity,
		&balance.MeasurementUnit,
		&balance.Batch,
		&balance.ZayavkaID,
		&balance.ZayavkaName,
		&balance.TrackingID,
		&balance.Status,
		&balance.HasOpenException,
		&createdAt,
	)
	if err == nil {
		balance.CreatedAt = createdAt.Format(time.RFC3339)
		section.BalanceItem = &balance
	} else if err != sql.ErrNoRows {
		return nil, err
	}

	exceptions, err := r.ListWarehouseExceptions(ctx, warehouseID, WarehouseExceptionFilter{
		CargoItemID: cargoItemID,
	})
	if err != nil {
		return nil, err
	}
	section.Exceptions = exceptions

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
		cargoItemID,
	)
	if err != nil {
		return nil, err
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
			return nil, err
		}
		row.AcceptedAt = acceptedAt.Format(time.RFC3339)
		section.KirimHistory = append(section.KirimHistory, row)
	}
	if err := kirimRows.Err(); err != nil {
		return nil, err
	}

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
		   AND (t.from_warehouse_id = $2 OR t.to_warehouse_id = $2)
		 ORDER BY tl.created_at DESC, tl.id DESC`,
		cargoItemID,
		warehouseID,
	)
	if err != nil {
		return nil, err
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
			return nil, err
		}
		row.CreatedAt = created.Format(time.RFC3339)
		section.Transfers = append(section.Transfers, row)
	}
	if err := transferRows.Err(); err != nil {
		return nil, err
	}

	return section, nil
}

func (r *Repo) RecalculateZayavkaWorkflowStatus(ctx context.Context, zayavkaID int64) error {
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if err := r.recalculateZayavkaWorkflowStatusTx(ctx, tx, zayavkaID); err != nil {
		return err
	}
	return tx.Commit()
}

func (r *Repo) recalculateZayavkaWorkflowStatusTx(ctx context.Context, tx *sql.Tx, zayavkaID int64) error {
	const eps = 1e-9

	var plannedQuantity float64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COALESCE(SUM(quantity), 0) FROM zayavka_cargo_items WHERE zayavka_id = $1`,
		zayavkaID,
	).Scan(&plannedQuantity); err != nil {
		return err
	}
	if plannedQuantity <= 0 {
		return nil
	}

	var shippedQuantity float64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COALESCE(SUM(tci.shipped_quantity), 0)
		 FROM tracking_cargo_items tci
		 JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
		 WHERE c.zayavka_id = $1`,
		zayavkaID,
	).Scan(&shippedQuantity); err != nil {
		return err
	}

	var acceptedTashqiQuantity float64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COALESCE(SUM(k.accepted_quantity), 0)
		 FROM warehouse_kirim_items k
		 JOIN zayavka_cargo_items c ON c.id = k.cargo_item_id
		 JOIN warehouses w ON w.id = k.warehouse_id
		 WHERE c.zayavka_id = $1
		   AND w.warehouse_type = 'tashqi'`,
		zayavkaID,
	).Scan(&acceptedTashqiQuantity); err != nil {
		return err
	}

	// Bir yukdagi ortiqcha qabul boshqa yukning kamomadini yopib yubormasligi uchun
	// har bir yuk rejasi bilan cheklanadi.
	var cappedTashqiQuantity float64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COALESCE(SUM(LEAST(accepted_quantity, quantity)), 0)
		 FROM (
		     SELECT c.quantity, SUM(k.accepted_quantity) AS accepted_quantity
		     FROM warehouse_kirim_items k
		     JOIN zayavka_cargo_items c ON c.id = k.cargo_item_id
		     JOIN warehouses w ON w.id = k.warehouse_id
		     WHERE c.zayavka_id = $1
		       AND w.warehouse_type = 'tashqi'
		     GROUP BY c.id, c.quantity
		 ) per_item`,
		zayavkaID,
	).Scan(&cappedTashqiQuantity); err != nil {
		return err
	}

	var resolvedTashqiExceptionQuantity float64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COALESCE(SUM(LEAST(
		            resolved_quantity,
		            GREATEST(shipped_quantity - accepted_quantity, 0)
		        )), 0)
		 FROM (
		     SELECT c.id,
		            COALESCE((
		                SELECT SUM(e.quantity)
		                FROM warehouse_exceptions e
		                JOIN warehouses ew ON ew.id = e.warehouse_id
		                WHERE e.cargo_item_id = c.id
		                  AND e.status = 'resolved'
		                  AND e.exception_code IN ('not_loaded', 'short_shipment')
		                  AND ew.warehouse_type = 'tashqi'
		            ), 0) AS resolved_quantity,
		            COALESCE((
		                SELECT SUM(tci.shipped_quantity)
		                FROM tracking_cargo_items tci
		                WHERE tci.cargo_item_id = c.id
		            ), 0) AS shipped_quantity,
		            COALESCE((
		                SELECT SUM(k.accepted_quantity)
		                FROM warehouse_kirim_items k
		                JOIN warehouses kw ON kw.id = k.warehouse_id
		                WHERE k.cargo_item_id = c.id
		                  AND kw.warehouse_type = 'tashqi'
		            ), 0) AS accepted_quantity
		     FROM zayavka_cargo_items c
		     WHERE c.zayavka_id = $1
		 ) accounted`,
		zayavkaID,
	).Scan(&resolvedTashqiExceptionQuantity); err != nil {
		return err
	}

	var inTransitQuantity float64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COALESCE(SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0)), 0)
		 FROM warehouse_transfer_lines tl
		 WHERE tl.zayavka_id = $1 AND tl.is_complete = FALSE`,
		zayavkaID,
	).Scan(&inTransitQuantity); err != nil {
		return err
	}

	var acceptedIchkiQuantity float64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COALESCE(SUM(tl.accepted_quantity), 0)
		 FROM warehouse_transfer_lines tl
		 WHERE tl.zayavka_id = $1`,
		zayavkaID,
	).Scan(&acceptedIchkiQuantity); err != nil {
		return err
	}

	movedTowardIchki := acceptedIchkiQuantity + inTransitQuantity
	// Yopilgan muammo miqdori ham hisobga olinadi: qabul + muammo = reja → to'liq omborda
	accountedTashqiQuantity := cappedTashqiQuantity + resolvedTashqiExceptionQuantity

	fullyAtIchki := acceptedIchkiQuantity > eps && inTransitQuantity <= eps && ((acceptedTashqiQuantity > eps && acceptedIchkiQuantity+eps >= acceptedTashqiQuantity) ||
		acceptedIchkiQuantity+eps >= plannedQuantity)

	fullyMovingToIchki := inTransitQuantity > eps && ((acceptedTashqiQuantity > eps && movedTowardIchki+eps >= acceptedTashqiQuantity) ||
		movedTowardIchki+eps >= plannedQuantity)

	newStatus := ZayavkaStatusPending
	switch {
	case fullyAtIchki:
		newStatus = ZayavkaStatusToliqIchkiOmborda
	case acceptedIchkiQuantity > eps:
		newStatus = ZayavkaStatusChalaIchkiOmborda
	case fullyMovingToIchki:
		newStatus = ZayavkaStatusToliqYoldaIchki
	case inTransitQuantity > eps:
		newStatus = ZayavkaStatusChalaYoldaIchki
	case accountedTashqiQuantity+eps >= plannedQuantity:
		newStatus = ZayavkaStatusToliqOmborda
	case acceptedTashqiQuantity > eps:
		newStatus = ZayavkaStatusChalaOmborda
	case shippedQuantity+eps >= plannedQuantity:
		newStatus = ZayavkaStatusToliqOrtildi
	case shippedQuantity > eps:
		newStatus = ZayavkaStatusChalaOrtildi
	}

	var currentStatus string
	if err := tx.QueryRowContext(
		ctx,
		`SELECT status FROM zayavkas WHERE id = $1`,
		zayavkaID,
	).Scan(&currentStatus); err != nil {
		return err
	}
	if currentStatus == newStatus {
		return nil
	}

	_, err := tx.ExecContext(
		ctx,
		`UPDATE zayavkas SET status = $1 WHERE id = $2`,
		newStatus,
		zayavkaID,
	)
	return err
}

func (r *Repo) RecalculateAllActiveZayavkaWorkflowStatuses(ctx context.Context) error {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT id FROM zayavkas WHERE active = TRUE ORDER BY id`,
	)
	if err != nil {
		return err
	}
	defer rows.Close()

	ids := make([]int64, 0)
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			return err
		}
		ids = append(ids, id)
	}
	if err := rows.Err(); err != nil {
		return err
	}

	for _, id := range ids {
		tx, err := r.store.db.BeginTx(ctx, nil)
		if err != nil {
			return err
		}
		if err := r.recalculateZayavkaWorkflowStatusTx(ctx, tx, id); err != nil {
			_ = tx.Rollback()
			return err
		}
		if err := tx.Commit(); err != nil {
			return err
		}
	}
	return nil
}
