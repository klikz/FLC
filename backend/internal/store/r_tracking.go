package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

var (
	ErrCargoItemNotFound      = errors.New("cargo item not found")
	ErrCargoItemAlreadyLoaded = errors.New("cargo item already loaded")
	ErrInvalidCargoSelection  = errors.New("invalid cargo selection")
	ErrNoShippedCargo         = errors.New("no shipped cargo")
)

func computeLoadStatus(shippedQuantity, plannedQuantity float64) string {
	if shippedQuantity <= 0 {
		return models.LoadStatusNotLoaded
	}
	if shippedQuantity < plannedQuantity {
		return models.LoadStatusPartial
	}
	return models.LoadStatusLoaded
}

func (r *Repo) ListTrackings(ctx context.Context) ([]models.Tracking, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT t.id, COALESCE(t.zayavka_id, 0), COALESCE(z.general_name, ''),
		        COALESCE(rg.name, ''),
		        COALESCE(w.name, ''),
		        t.car_number, COALESCE(a.name, ''),
		        t.loading_date, t.expected_arrival_date,
		        t.amount_usd, t.extra_costs_usd, t.usd_cny_rate, t.amount_cny, t.extra_costs_cny,
		        COALESCE(t.warehouse_id, 0), COALESCE(t.agent_id, 0),
		        COALESCE(t.created_by, 0), t.created_at
		 FROM trackings t
		 LEFT JOIN zayavkas z ON z.id = t.zayavka_id
		 LEFT JOIN regions rg ON rg.id = z.region_id
		 LEFT JOIN warehouses w ON w.id = t.warehouse_id
		 LEFT JOIN agents a ON a.id = t.agent_id
		 WHERE EXISTS (
		     SELECT 1
		     FROM tracking_cargo_items tci
		     LEFT JOIN warehouse_kirim_items k
		       ON k.cargo_item_id = tci.cargo_item_id
		      AND k.warehouse_id = t.warehouse_id
		     WHERE tci.tracking_id = t.id
		       AND tci.shipped_quantity > 0
		       AND COALESCE(k.accepted_quantity, 0) + COALESCE(k.rejected_quantity, 0) < tci.shipped_quantity
		       AND COALESCE(k.accepted_quantity, 0) + COALESCE((
		           SELECT SUM(e.quantity)
		           FROM warehouse_exceptions e
		           WHERE e.cargo_item_id = tci.cargo_item_id
		             AND e.warehouse_id = t.warehouse_id
		             AND e.status = 'resolved'
		       ), 0) < tci.shipped_quantity
		 )
		 ORDER BY t.id DESC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.Tracking, 0)
	for rows.Next() {
		var item models.Tracking
		var loadingDate time.Time
		var expectedArrivalDate sql.NullTime
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.RegionName,
			&item.WarehouseName,
			&item.CarNumber,
			&item.AgentName,
			&loadingDate,
			&expectedArrivalDate,
			&item.AmountUSD,
			&item.ExtraCostsUSD,
			&item.UsdCnyRate,
			&item.AmountCNY,
			&item.ExtraCostsCNY,
			&item.WarehouseID,
			&item.AgentID,
			&item.CreatedBy,
			&createdAt,
		); err != nil {
			return nil, err
		}
		item.LoadingDate = loadingDate.Format("2006-01-02")
		item.ExpectedArrivalDate = formatOptionalDate(expectedArrivalDate)
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) GetTrackingByID(ctx context.Context, id int64) (models.Tracking, error) {
	var item models.Tracking
	var loadingDate time.Time
	var expectedArrivalDate sql.NullTime
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT t.id, COALESCE(t.zayavka_id, 0), COALESCE(z.general_name, ''),
		        COALESCE(rg.name, ''),
		        COALESCE(t.warehouse_id, 0), COALESCE(w.name, ''),
		        COALESCE(t.agent_id, 0), COALESCE(a.name, ''),
		        t.loading_date, t.expected_arrival_date, t.car_number,
		        t.amount_usd, t.extra_costs_usd, t.usd_cny_rate, t.amount_cny, t.extra_costs_cny,
		        COALESCE(t.created_by, 0), t.created_at,
		        EXISTS (
		            SELECT 1
		            FROM warehouse_exceptions e
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = e.cargo_item_id
		            WHERE tci.tracking_id = t.id AND e.status <> 'resolved'
		        ),
		        COALESCE((
		            SELECT COUNT(*)::INT
		            FROM warehouse_exceptions e
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = e.cargo_item_id
		            WHERE tci.tracking_id = t.id AND e.status <> 'resolved'
		        ), 0),
		        COALESCE((
		            SELECT COUNT(*)::INT
		            FROM warehouse_exceptions e
		            INNER JOIN tracking_cargo_items tci ON tci.cargo_item_id = e.cargo_item_id
		            WHERE tci.tracking_id = t.id AND e.status = 'resolved'
		        ), 0)
		 FROM trackings t
		 LEFT JOIN zayavkas z ON z.id = t.zayavka_id
		 LEFT JOIN regions rg ON rg.id = z.region_id
		 LEFT JOIN warehouses w ON w.id = t.warehouse_id
		 LEFT JOIN agents a ON a.id = t.agent_id
		 WHERE t.id = $1`,
		id,
	).Scan(
		&item.ID,
		&item.ZayavkaID,
		&item.ZayavkaName,
		&item.RegionName,
		&item.WarehouseID,
		&item.WarehouseName,
		&item.AgentID,
		&item.AgentName,
		&loadingDate,
		&expectedArrivalDate,
		&item.CarNumber,
		&item.AmountUSD,
		&item.ExtraCostsUSD,
		&item.UsdCnyRate,
		&item.AmountCNY,
		&item.ExtraCostsCNY,
		&item.CreatedBy,
		&createdAt,
		&item.HasOpenException,
		&item.OpenExceptionCount,
		&item.ResolvedExceptionCount,
	)
	if err != nil {
		return item, err
	}
	item.LoadingDate = loadingDate.Format("2006-01-02")
	item.ExpectedArrivalDate = formatOptionalDate(expectedArrivalDate)
	item.CreatedAt = createdAt.Format(time.RFC3339)
	locked, lockErr := r.sourceHasActiveSettlement(ctx, id, 0)
	if lockErr != nil {
		return item, lockErr
	}
	item.ExtraCostsLocked = locked
	return item, nil
}

func (r *Repo) GetTrackingCargoItems(ctx context.Context, trackingID int64) ([]models.TrackingCargoItem, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT c.id, c.name, COALESCE(c.model, ''), c.quantity, c.quantity,
		        tci.shipped_quantity,
		        COALESCE((
		            SELECT SUM(k.accepted_quantity)
		            FROM warehouse_kirim_items k
		            WHERE k.tracking_id = tci.tracking_id AND k.cargo_item_id = c.id
		        ), 0),
		        COALESCE((
		            SELECT SUM(k.rejected_quantity)
		            FROM warehouse_kirim_items k
		            WHERE k.tracking_id = tci.tracking_id AND k.cargo_item_id = c.id
		        ), 0),
		        COALESCE((
		            SELECT BOOL_OR(k.is_complete)
		            FROM warehouse_kirim_items k
		            WHERE k.tracking_id = tci.tracking_id AND k.cargo_item_id = c.id
		        ), FALSE),
		        tci.load_status,
		        COALESCE(tci.amount_usd, 0),
		        COALESCE(tci.usd_cny_rate, 0),
		        COALESCE(tci.amount_cny, 0),
		        c.measurement_unit_id, COALESCE(c.batch, ''),
		        COALESCE(c.zayavka_id, 0), COALESCE(z.general_name, ''),
		        COALESCE(z.receiver_id, 0), COALESCE(recv.name, ''),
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
		        COALESCE((
		            SELECT COUNT(*)::INT
		            FROM warehouse_exceptions e
		            WHERE e.cargo_item_id = c.id AND e.status = 'resolved'
		        ), 0)
		 FROM tracking_cargo_items tci
		 JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
		 LEFT JOIN zayavkas z ON z.id = c.zayavka_id
		 LEFT JOIN receivers recv ON recv.id = z.receiver_id
		 WHERE tci.tracking_id = $1
		 ORDER BY c.sort_order, c.id`,
		trackingID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.TrackingCargoItem, 0)
	for rows.Next() {
		var item models.TrackingCargoItem
		if err := rows.Scan(
			&item.ID,
			&item.Name,
			&item.Model,
			&item.Quantity,
			&item.PlannedQuantity,
			&item.ShippedQuantity,
			&item.AcceptedQuantity,
			&item.RejectedQuantity,
			&item.IsComplete,
			&item.LoadStatus,
			&item.AmountUSD,
			&item.UsdCnyRate,
			&item.AmountCNY,
			&item.MeasurementUnitID,
			&item.Batch,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.ReceiverID,
			&item.ReceiverName,
			&item.HasOpenException,
			&item.OpenExceptionCodes,
			&item.ResolvedExceptionCount,
		); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) TrackingExists(ctx context.Context, id int64) (bool, error) {
	var exists bool
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT EXISTS (SELECT 1 FROM trackings WHERE id = $1)`,
		id,
	).Scan(&exists)
	return exists, err
}

func (r *Repo) CreateTracking(ctx context.Context, request models.CreateTrackingRequest, createdBy int64) (models.Tracking, error) {
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.Tracking{}, err
	}
	defer tx.Rollback()

	loadingDate, expectedArrivalDate, err := validateAndParseArrivalDates(
		request.LoadingDate,
		request.ExpectedArrivalDate,
	)
	if err != nil {
		if errors.Is(err, ErrInvalidArrivalDate) {
			return models.Tracking{}, err
		}
		return models.Tracking{}, fmt.Errorf("invalid loading date")
	}

	var warehouseType string
	if err := tx.QueryRowContext(
		ctx,
		`SELECT warehouse_type
		 FROM warehouses
		 WHERE id = $1 AND deleted_at IS NULL`,
		request.WarehouseID,
	).Scan(&warehouseType); err != nil {
		if err == sql.ErrNoRows {
			return models.Tracking{}, sql.ErrNoRows
		}
		return models.Tracking{}, err
	}
	if warehouseType != models.WarehouseTypeTashqi {
		return models.Tracking{}, sql.ErrNoRows
	}

	agentExists, err := r.AgentExists(ctx, request.AgentID)
	if err != nil {
		return models.Tracking{}, err
	}
	if !agentExists {
		return models.Tracking{}, sql.ErrNoRows
	}

	settings, err := r.GetChinaTruckSettings(ctx)
	if err != nil {
		return models.Tracking{}, err
	}
	usdCnyRate, err := resolveUsdCnyRate(request.UsdCnyRate, settings.UsdCnyRate)
	if err != nil {
		return models.Tracking{}, err
	}
	amountUSD := roundMoney(request.AmountUSD)
	extraCostsUSD := roundMoney(request.ExtraCostsUSD)
	amountCNY := toCNY(amountUSD, usdCnyRate)
	extraCostsCNY := toCNY(extraCostsUSD, usdCnyRate)

	uniqueLines := make([]models.TrackingCargoLineInput, 0, len(request.CargoItems))
	seenCargo := make(map[int64]struct{}, len(request.CargoItems))
	var amountSum float64
	for _, line := range request.CargoItems {
		if line.CargoItemID <= 0 {
			continue
		}
		line.AmountUSD = roundMoney(line.AmountUSD)
		if line.ShippedQuantity < 0 || line.AmountUSD < 0 {
			return models.Tracking{}, ErrInvalidCargoSelection
		}
		if _, ok := seenCargo[line.CargoItemID]; ok {
			return models.Tracking{}, ErrInvalidCargoSelection
		}
		seenCargo[line.CargoItemID] = struct{}{}
		if line.ShippedQuantity == 0 {
			continue
		}
		amountSum += line.AmountUSD
		uniqueLines = append(uniqueLines, line)
	}
	if len(uniqueLines) == 0 {
		return models.Tracking{}, ErrNoShippedCargo
	}
	// Cargo line amounts include freight + extra costs (unit cost / tan narx).
	if !amountsMatch(amountUSD+extraCostsUSD, amountSum) {
		return models.Tracking{}, ErrAmountMismatch
	}
	sort.Slice(uniqueLines, func(i, j int) bool {
		return uniqueLines[i].CargoItemID < uniqueLines[j].CargoItemID
	})

	type cargoMeta struct {
		ZayavkaID       int64
		PlannedQuantity float64
		WeightKg        float64
		VolumeM3        float64
		UsedWeightKg    float64
		UsedVolumeM3    float64
	}
	plannedQuantities := make(map[int64]float64, len(uniqueLines))
	cumulativeQuantities := make(map[int64]float64, len(uniqueLines))
	metaByCargo := make(map[int64]cargoMeta, len(uniqueLines))
	affectedZayavkas := make(map[int64]struct{})
	var primaryZayavkaID int64
	var totalWeightKg float64

	for _, line := range uniqueLines {
		var meta cargoMeta
		err := tx.QueryRowContext(
			ctx,
			`SELECT zayavka_id, quantity, weight, volume_m3
			 FROM zayavka_cargo_items
			 WHERE id = $1
			 FOR UPDATE`,
			line.CargoItemID,
		).Scan(&meta.ZayavkaID, &meta.PlannedQuantity, &meta.WeightKg, &meta.VolumeM3)
		if err != nil {
			if err == sql.ErrNoRows {
				return models.Tracking{}, ErrCargoItemNotFound
			}
			return models.Tracking{}, err
		}

		var alreadyShipped float64
		if err := tx.QueryRowContext(
			ctx,
			`SELECT COALESCE(SUM(shipped_quantity), 0)
			 FROM tracking_cargo_items
			 WHERE cargo_item_id = $1`,
			line.CargoItemID,
		).Scan(&alreadyShipped); err != nil {
			return models.Tracking{}, err
		}
		const eps = 1e-9
		if line.ShippedQuantity < 0 || alreadyShipped+line.ShippedQuantity > meta.PlannedQuantity+eps {
			return models.Tracking{}, ErrInvalidCargoSelection
		}

		ratio := 1.0
		if meta.PlannedQuantity > 0 {
			ratio = line.ShippedQuantity / meta.PlannedQuantity
		}
		meta.UsedWeightKg = meta.WeightKg * ratio
		meta.UsedVolumeM3 = meta.VolumeM3 * ratio
		totalWeightKg += meta.UsedWeightKg

		plannedQuantities[line.CargoItemID] = meta.PlannedQuantity
		cumulativeQuantities[line.CargoItemID] = alreadyShipped + line.ShippedQuantity
		metaByCargo[line.CargoItemID] = meta
		affectedZayavkas[meta.ZayavkaID] = struct{}{}
		if primaryZayavkaID == 0 {
			primaryZayavkaID = meta.ZayavkaID
		}
	}

	if totalWeightKg > settings.MaxWeightKg+1e-6 {
		return models.Tracking{}, ErrWeightCapacityExceeded
	}

	if request.ZayavkaID > 0 {
		for _, meta := range metaByCargo {
			if meta.ZayavkaID != request.ZayavkaID {
				return models.Tracking{}, ErrInvalidCargoSelection
			}
		}
		primaryZayavkaID = request.ZayavkaID
	} else {
		sameZayavka := true
		for _, meta := range metaByCargo {
			if meta.ZayavkaID != primaryZayavkaID {
				sameZayavka = false
				break
			}
		}
		if !sameZayavka {
			primaryZayavkaID = 0
		}
	}

	var tracking models.Tracking
	var createdAt time.Time
	var zayavkaID sql.NullInt64
	if primaryZayavkaID > 0 {
		zayavkaID = sql.NullInt64{Int64: primaryZayavkaID, Valid: true}
	}
	err = tx.QueryRowContext(
		ctx,
		`INSERT INTO trackings (
			zayavka_id, warehouse_id, agent_id, loading_date, expected_arrival_date,
			car_number, amount_usd, extra_costs_usd, usd_cny_rate, amount_cny, extra_costs_cny, created_by
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
		RETURNING id, COALESCE(zayavka_id, 0), loading_date, expected_arrival_date, car_number,
			amount_usd, extra_costs_usd, usd_cny_rate, amount_cny, extra_costs_cny,
			COALESCE(created_by, 0), created_at`,
		zayavkaID,
		request.WarehouseID,
		request.AgentID,
		loadingDate,
		expectedArrivalDate,
		strings.TrimSpace(request.CarNumber),
		amountUSD,
		extraCostsUSD,
		usdCnyRate,
		amountCNY,
		extraCostsCNY,
		createdBy,
	).Scan(
		&tracking.ID,
		&tracking.ZayavkaID,
		&loadingDate,
		&expectedArrivalDate,
		&tracking.CarNumber,
		&tracking.AmountUSD,
		&tracking.ExtraCostsUSD,
		&tracking.UsdCnyRate,
		&tracking.AmountCNY,
		&tracking.ExtraCostsCNY,
		&tracking.CreatedBy,
		&createdAt,
	)
	if err != nil {
		return models.Tracking{}, err
	}
	tracking.LoadingDate = loadingDate.Format("2006-01-02")
	tracking.ExpectedArrivalDate = expectedArrivalDate.Format("2006-01-02")
	tracking.CreatedAt = createdAt.Format(time.RFC3339)
	tracking.WarehouseID = request.WarehouseID
	tracking.AgentID = request.AgentID

	for _, line := range uniqueLines {
		plannedQuantity := plannedQuantities[line.CargoItemID]
		loadStatus := computeLoadStatus(cumulativeQuantities[line.CargoItemID], plannedQuantity)
		meta := metaByCargo[line.CargoItemID]
		lineAmountCNY := toCNY(line.AmountUSD, usdCnyRate)
		if _, err := tx.ExecContext(
			ctx,
			`INSERT INTO tracking_cargo_items (
				tracking_id, cargo_item_id, shipped_quantity, load_status,
				amount_usd, usd_cny_rate, amount_cny
			) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
			tracking.ID,
			line.CargoItemID,
			line.ShippedQuantity,
			loadStatus,
			line.AmountUSD,
			usdCnyRate,
			lineAmountCNY,
		); err != nil {
			return models.Tracking{}, err
		}

		if err := r.addCargoCostDetailAndAggregateTx(
			ctx,
			tx,
			line.CargoItemID,
			request.AgentID,
			tracking.ID,
			0,
			line.ShippedQuantity,
			line.AmountUSD,
			usdCnyRate,
			lineAmountCNY,
			meta.UsedWeightKg,
			meta.UsedVolumeM3,
		); err != nil {
			return models.Tracking{}, err
		}
	}

	for zayavkaID := range affectedZayavkas {
		if err := r.recalculateZayavkaWorkflowStatusTx(ctx, tx, zayavkaID); err != nil {
			return models.Tracking{}, err
		}
	}

	if tracking.ZayavkaID > 0 {
		if err := tx.QueryRowContext(
			ctx,
			`SELECT COALESCE(general_name, '') FROM zayavkas WHERE id = $1`,
			tracking.ZayavkaID,
		).Scan(&tracking.ZayavkaName); err != nil && err != sql.ErrNoRows {
			return models.Tracking{}, err
		}
	}

	if err := tx.QueryRowContext(
		ctx,
		`SELECT name FROM warehouses WHERE id = $1`,
		request.WarehouseID,
	).Scan(&tracking.WarehouseName); err != nil {
		return models.Tracking{}, err
	}

	if err := tx.QueryRowContext(
		ctx,
		`SELECT name FROM agents WHERE id = $1`,
		request.AgentID,
	).Scan(&tracking.AgentName); err != nil {
		return models.Tracking{}, err
	}

	chargeUSD := amountUSD + extraCostsUSD
	chargeCNY := amountCNY + extraCostsCNY
	if chargeUSD > 0 {
		if err := r.createAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
			AgentID:    request.AgentID,
			EntryType:  models.AgentLedgerEntryTypeTrackingCharge,
			Direction:  models.AgentLedgerDirectionPlus,
			AmountUSD:  chargeUSD,
			UsdCnyRate: usdCnyRate,
			AmountCNY:  chargeCNY,
			TrackingID: tracking.ID,
			ZayavkaID:  tracking.ZayavkaID,
			Comment:    strings.TrimSpace(request.CarNumber),
			CreatedBy:  createdBy,
		}); err != nil {
			return models.Tracking{}, err
		}
	}

	if extraCostsUSD > 0 {
		if _, err := tx.ExecContext(
			ctx,
			`INSERT INTO tracking_extra_cost_entries (
				tracking_id, amount_usd, amount_cny, usd_cny_rate, comment, created_by
			) VALUES ($1, $2, $3, $4, $5, NULLIF($6, 0))`,
			tracking.ID,
			extraCostsUSD,
			extraCostsCNY,
			usdCnyRate,
			"Boshlang'ich qo'shimcha xarajat",
			createdBy,
		); err != nil {
			return models.Tracking{}, err
		}
	}

	if err := tx.Commit(); err != nil {
		return models.Tracking{}, err
	}
	return tracking, nil
}

func (r *Repo) ListTrackingExtraCostEntries(
	ctx context.Context,
	trackingID int64,
) ([]models.TrackingExtraCostEntry, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT e.id, e.tracking_id, e.amount_usd, e.amount_cny, e.usd_cny_rate, e.comment,
		        COALESCE(e.created_by, 0), COALESCE(u.username, ''), e.created_at
		 FROM tracking_extra_cost_entries e
		 LEFT JOIN users u ON u.id = e.created_by
		 WHERE e.tracking_id = $1
		 ORDER BY e.created_at DESC, e.id DESC`,
		trackingID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.TrackingExtraCostEntry, 0)
	for rows.Next() {
		var item models.TrackingExtraCostEntry
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.TrackingID,
			&item.AmountUSD,
			&item.AmountCNY,
			&item.UsdCnyRate,
			&item.Comment,
			&item.CreatedBy,
			&item.CreatedByUsername,
			&createdAt,
		); err != nil {
			return nil, err
		}
		item.CreatedAt = createdAt.Format(time.RFC3339)
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) AddTrackingExtraCost(
	ctx context.Context,
	trackingID int64,
	amountUSD float64,
	comment string,
	createdBy int64,
) (models.Tracking, error) {
	amountUSD = roundMoney(amountUSD)
	comment = strings.TrimSpace(comment)
	if amountUSD <= 0 || comment == "" {
		return models.Tracking{}, ErrInvalidTransfer
	}

	settings, err := r.GetChinaTruckSettings(ctx)
	if err != nil {
		return models.Tracking{}, err
	}

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.Tracking{}, err
	}
	defer tx.Rollback()

	var freightUSD float64
	var oldExtraUSD float64
	var usdCnyRate float64
	var agentID int64
	var zayavkaID int64
	var carNumber string
	err = tx.QueryRowContext(
		ctx,
		`SELECT amount_usd, extra_costs_usd, usd_cny_rate, COALESCE(agent_id, 0), COALESCE(zayavka_id, 0), car_number
		 FROM trackings
		 WHERE id = $1
		 FOR UPDATE`,
		trackingID,
	).Scan(&freightUSD, &oldExtraUSD, &usdCnyRate, &agentID, &zayavkaID, &carNumber)
	if err != nil {
		return models.Tracking{}, err
	}
	locked, err := r.sourceHasActiveSettlementTx(ctx, tx, trackingID, 0)
	if err != nil {
		return models.Tracking{}, err
	}
	if locked {
		return models.Tracking{}, ErrExtraCostLocked
	}
	if usdCnyRate <= 0 {
		usdCnyRate = settings.UsdCnyRate
	}
	if usdCnyRate <= 0 {
		return models.Tracking{}, ErrInvalidFxRate
	}

	entryAmountCNY := toCNY(amountUSD, usdCnyRate)
	if _, err := tx.ExecContext(
		ctx,
		`INSERT INTO tracking_extra_cost_entries (
			tracking_id, amount_usd, amount_cny, usd_cny_rate, comment, created_by
		) VALUES ($1, $2, $3, $4, $5, NULLIF($6, 0))`,
		trackingID,
		amountUSD,
		entryAmountCNY,
		usdCnyRate,
		comment,
		createdBy,
	); err != nil {
		return models.Tracking{}, err
	}

	extraCostsUSD := roundMoney(oldExtraUSD + amountUSD)
	if err := r.reallocateTrackingCostsTx(
		ctx,
		tx,
		trackingID,
		freightUSD,
		extraCostsUSD,
		usdCnyRate,
		agentID,
		zayavkaID,
		carNumber,
		settings,
		createdBy,
	); err != nil {
		return models.Tracking{}, err
	}

	if err := tx.Commit(); err != nil {
		return models.Tracking{}, err
	}
	return r.GetTrackingByID(ctx, trackingID)
}

func (r *Repo) reallocateTrackingCostsTx(
	ctx context.Context,
	tx *sql.Tx,
	trackingID int64,
	amountUSD float64,
	extraCostsUSD float64,
	usdCnyRate float64,
	agentID int64,
	zayavkaID int64,
	carNumber string,
	settings models.ChinaTruckSettings,
	createdBy int64,
) error {
	rows, err := tx.QueryContext(
		ctx,
		`SELECT id, cargo_item_id, shipped_quantity, amount_usd, amount_cny, weight_kg, volume_m3
		 FROM cargo_unit_costs
		 WHERE tracking_id = $1
		 ORDER BY id`,
		trackingID,
	)
	if err != nil {
		return err
	}

	type costRow struct {
		ID              int64
		CargoItemID     int64
		ShippedQuantity float64
		AmountUSD       float64
		AmountCNY       float64
		WeightKg        float64
		VolumeM3        float64
	}
	costs := make([]costRow, 0)
	for rows.Next() {
		var row costRow
		if err := rows.Scan(
			&row.ID,
			&row.CargoItemID,
			&row.ShippedQuantity,
			&row.AmountUSD,
			&row.AmountCNY,
			&row.WeightKg,
			&row.VolumeM3,
		); err != nil {
			rows.Close()
			return err
		}
		costs = append(costs, row)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()
	if len(costs) == 0 {
		return ErrInvalidTransfer
	}

	weights := make([]float64, len(costs))
	volumes := make([]float64, len(costs))
	for i, row := range costs {
		weights[i] = row.WeightKg
		volumes[i] = row.VolumeM3
	}
	newTotal := roundMoney(amountUSD + extraCostsUSD)
	newAmounts := allocateAmountsByCW(
		weights,
		volumes,
		settings.MaxWeightKg,
		settings.MaxVolumeM3,
		newTotal,
	)

	for i, row := range costs {
		newUSD := newAmounts[i]
		newCNY := toCNY(newUSD, usdCnyRate)
		unitCost := 0.0
		if row.ShippedQuantity > 0 {
			unitCost = newUSD / row.ShippedQuantity
		}
		deltaUSD := roundMoney(newUSD - row.AmountUSD)
		deltaCNY := roundMoney(newCNY - row.AmountCNY)

		if _, err := tx.ExecContext(
			ctx,
			`UPDATE cargo_unit_costs
			 SET amount_usd = $1,
			     amount_cny = $2,
			     usd_cny_rate = $3,
			     unit_cost = $4
			 WHERE id = $5`,
			newUSD,
			newCNY,
			usdCnyRate,
			unitCost,
			row.ID,
		); err != nil {
			return err
		}

		if _, err := tx.ExecContext(
			ctx,
			`UPDATE tracking_cargo_items
			 SET amount_usd = $1,
			     amount_cny = $2,
			     usd_cny_rate = $3
			 WHERE tracking_id = $4 AND cargo_item_id = $5`,
			newUSD,
			newCNY,
			usdCnyRate,
			trackingID,
			row.CargoItemID,
		); err != nil {
			return err
		}

		if deltaUSD != 0 || deltaCNY != 0 {
			if _, err := tx.ExecContext(
				ctx,
				`UPDATE zayavka_cargo_items
				 SET total_cost_usd = total_cost_usd + $1,
				     total_cost_cny = total_cost_cny + $2,
				     avg_unit_cost_usd = CASE
				         WHEN quantity > 0 THEN (total_cost_usd + $1) / quantity
				         ELSE 0
				     END
				 WHERE id = $3`,
				deltaUSD,
				deltaCNY,
				row.CargoItemID,
			); err != nil {
				return err
			}
		}
	}

	extraCostsCNY := toCNY(extraCostsUSD, usdCnyRate)
	amountCNY := toCNY(amountUSD, usdCnyRate)
	if _, err := tx.ExecContext(
		ctx,
		`UPDATE trackings
		 SET extra_costs_usd = $1,
		     extra_costs_cny = $2,
		     amount_cny = $3,
		     usd_cny_rate = $4
		 WHERE id = $5`,
		extraCostsUSD,
		extraCostsCNY,
		amountCNY,
		usdCnyRate,
		trackingID,
	); err != nil {
		return err
	}

	chargeUSD := newTotal
	chargeCNY := toCNY(chargeUSD, usdCnyRate)
	result, err := tx.ExecContext(
		ctx,
		`UPDATE agent_ledger_entries
		 SET amount_usd = $1,
		     amount_cny = $2,
		     usd_cny_rate = $3
		 WHERE tracking_id = $4 AND entry_type = $5 AND voided_at IS NULL`,
		chargeUSD,
		chargeCNY,
		usdCnyRate,
		trackingID,
		models.AgentLedgerEntryTypeTrackingCharge,
	)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 && chargeUSD > 0 && agentID > 0 {
		if err := r.createAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
			AgentID:    agentID,
			EntryType:  models.AgentLedgerEntryTypeTrackingCharge,
			Direction:  models.AgentLedgerDirectionPlus,
			AmountUSD:  chargeUSD,
			UsdCnyRate: usdCnyRate,
			AmountCNY:  chargeCNY,
			TrackingID: trackingID,
			ZayavkaID:  zayavkaID,
			Comment:    carNumber,
			CreatedBy:  createdBy,
		}); err != nil {
			return err
		}
	}

	return nil
}
