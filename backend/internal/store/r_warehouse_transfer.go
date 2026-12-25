package store

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

var (
	ErrInvalidTransfer          = errors.New("invalid transfer")
	ErrInvalidTransferWarehouse = errors.New("invalid transfer warehouse")
	ErrCargoHasOpenException    = errors.New("cargo has open exception")
	ErrTransferLineComplete     = errors.New("transfer line already complete")
)

func (r *Repo) CreateWarehouseTransfer(
	ctx context.Context,
	request models.CreateWarehouseTransferRequest,
	createdBy int64,
) (models.WarehouseTransfer, error) {
	var empty models.WarehouseTransfer
	fromID := request.FromWarehouseID
	toID := request.ToWarehouseID
	agentID := request.AgentID
	carNumber := strings.TrimSpace(request.CarNumber)
	driverName := strings.TrimSpace(request.DriverName)
	truckProfile := strings.TrimSpace(request.TruckProfile)
	if truckProfile == "" {
		truckProfile = models.TruckProfileUzb
	}
	if truckProfile != models.TruckProfileUzb && truckProfile != models.TruckProfileChina {
		return empty, ErrInvalidTransfer
	}
	loadingDate, expectedArrivalDate, err := validateAndParseArrivalDates(
		request.LoadingDate,
		request.ExpectedArrivalDate,
	)
	if err != nil || carNumber == "" || len(request.Lines) == 0 {
		if errors.Is(err, ErrInvalidArrivalDate) {
			return empty, ErrInvalidArrivalDate
		}
		return empty, ErrInvalidTransfer
	}
	if fromID == toID {
		return empty, ErrInvalidTransferWarehouse
	}
	if request.MaxWeightKg <= 0 || request.MaxVolumeM3 <= 0 {
		return empty, ErrInvalidTransfer
	}

	omborCur, amountUSD, amountCNY, err := moneyAmounts(request.AmountUSD, request.AmountCNY)
	if err != nil {
		return empty, err
	}
	extraCur, extraCostsUSD, extraCostsCNY, err := moneyAmounts(request.ExtraCostsUSD, request.ExtraCostsCNY)
	if err != nil {
		return empty, err
	}
	agentCur, agentAmountUSD, agentAmountCNY, err := moneyAmounts(request.AgentAmountUSD, request.AgentAmountCNY)
	if err != nil {
		return empty, err
	}

	_, declarantAmountUSD, declarantAmountCNY, err := moneyAmounts(request.DeclarantAmountUSD, request.DeclarantAmountCNY)
	if err != nil {
		return empty, err
	}
	declarantID := request.DeclarantAgentID
	if declarantID < 0 {
		return empty, ErrInvalidTransfer
	}
	if declarantID == 0 && (declarantAmountUSD > 0.004 || declarantAmountCNY > 0.004) {
		return empty, ErrInvalidTransfer
	}

	uniqueLines := make([]models.WarehouseTransferLineInput, 0, len(request.Lines))
	seenBalance := make(map[int64]struct{}, len(request.Lines))
	var amountSumUSD, amountSumCNY float64
	for _, line := range request.Lines {
		if line.BalanceItemID <= 0 || line.ShippedQuantity <= 0 {
			return empty, ErrInvalidTransfer
		}
		line.AmountUSD = roundMoney(line.AmountUSD)
		line.AmountCNY = roundMoney(line.AmountCNY)
		if line.AmountUSD < 0 || line.AmountCNY < 0 {
			return empty, ErrInvalidTransfer
		}
		if _, ok := seenBalance[line.BalanceItemID]; ok {
			return empty, ErrInvalidTransfer
		}
		seenBalance[line.BalanceItemID] = struct{}{}
		amountSumUSD += line.AmountUSD
		amountSumCNY += line.AmountCNY
		uniqueLines = append(uniqueLines, line)
	}
	if !amountsMatch(amountUSD+agentAmountUSD+extraCostsUSD+declarantAmountUSD, amountSumUSD) ||
		!amountsMatch(amountCNY+agentAmountCNY+extraCostsCNY+declarantAmountCNY, amountSumCNY) {
		return empty, ErrAmountMismatch
	}

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return empty, err
	}
	defer tx.Rollback()

	var fromType, toType string
	if err := tx.QueryRowContext(
		ctx,
		`SELECT warehouse_type FROM warehouses WHERE id = $1 AND deleted_at IS NULL`,
		fromID,
	).Scan(&fromType); err != nil {
		return empty, err
	}
	if err := tx.QueryRowContext(
		ctx,
		`SELECT warehouse_type FROM warehouses WHERE id = $1 AND deleted_at IS NULL`,
		toID,
	).Scan(&toType); err != nil {
		return empty, err
	}
	if fromType != models.WarehouseTypeTashqi || toType != models.WarehouseTypeIchki {
		return empty, ErrInvalidTransferWarehouse
	}
	// Yo'lkira agent qarzi emas: agent ixtiyoriy (eski mijozlar uchun), asosiy oqim — agentsiz.
	if agentID > 0 {
		var agentType string
		if err := tx.QueryRowContext(
			ctx,
			`SELECT agent_type FROM agents WHERE id = $1 AND deleted_at IS NULL`,
			agentID,
		).Scan(&agentType); err != nil {
			return empty, err
		}
		if agentType != models.AgentTypeTransfer {
			return empty, ErrInvalidTransfer
		}
	}
	if declarantID > 0 {
		var declarantType string
		if err := tx.QueryRowContext(
			ctx,
			`SELECT agent_type FROM agents WHERE id = $1 AND deleted_at IS NULL`,
			declarantID,
		).Scan(&declarantType); err != nil {
			return empty, err
		}
		if declarantType != models.AgentTypeTransfer {
			return empty, ErrInvalidTransfer
		}
	}

	type lineMeta struct {
		TashqiBalanceID   int64
		TransitBalanceID  int64
		CargoItemID       int64
		ZayavkaID         int64
		KirimItemID       int64
		Name              string
		Model             string
		MeasurementUnitID sql.NullInt64
		Batch             string
		TrackingID        sql.NullInt64
		UsedWeightKg      float64
		UsedVolumeM3      float64
		Shipped           float64
		AmountUSD         float64
		AmountCNY         float64
		TashqiQtyBefore   float64
	}
	metas := make([]lineMeta, 0, len(uniqueLines))
	var totalWeightKg float64
	var totalVolumeM3 float64
	zayavkaIDs := map[int64]struct{}{}

	var transitWarehouseID int64
	if err := tx.QueryRowContext(
		ctx,
		`SELECT id FROM warehouses
		 WHERE warehouse_type = $1 AND deleted_at IS NULL
		 ORDER BY id LIMIT 1`,
		models.WarehouseTypeTranzit,
	).Scan(&transitWarehouseID); err != nil {
		return empty, err
	}

	for _, line := range uniqueLines {
		var balanceID int64
		var cargoItemID int64
		var zayavkaID int64
		var status string
		var warehouseID int64
		var quantity float64
		var kirimItemID int64
		var name string
		var model sql.NullString
		var measurementUnitID sql.NullInt64
		var batch sql.NullString
		var trackingID sql.NullInt64
		var plannedQty float64
		var weightKg float64
		var volumeM3 float64
		err := tx.QueryRowContext(
			ctx,
			`SELECT b.id, b.cargo_item_id, b.zayavka_id, b.status, b.warehouse_id,
			        b.quantity, b.kirim_item_id,
			        COALESCE(b.name, ''),
			        b.model,
			        b.measurement_unit_id,
			        b.batch,
			        b.tracking_id,
			        COALESCE(c.quantity, b.quantity),
			        COALESCE(c.weight, 0),
			        COALESCE(c.volume_m3, 0)
			 FROM warehouse_balance_items b
			 LEFT JOIN zayavka_cargo_items c ON c.id = b.cargo_item_id
			 WHERE b.id = $1
			 FOR UPDATE OF b`,
			line.BalanceItemID,
		).Scan(
			&balanceID, &cargoItemID, &zayavkaID, &status, &warehouseID,
			&quantity, &kirimItemID, &name, &model, &measurementUnitID, &batch, &trackingID,
			&plannedQty, &weightKg, &volumeM3,
		)
		if err != nil {
			return empty, err
		}

		if warehouseID != fromID {
			return empty, ErrInvalidTransfer
		}
		if status != models.WarehouseBalanceStatusOmborda {
			return empty, ErrBalanceNotAvailable
		}
		available := quantity
		const eps = 1e-9
		if line.ShippedQuantity > available+eps {
			return empty, ErrInvalidChiqimQuantities
		}
		if line.ShippedQuantity > available {
			line.ShippedQuantity = available
		}

		var hasOpenException bool
		if err := tx.QueryRowContext(
			ctx,
			`SELECT EXISTS (
				SELECT 1
				FROM warehouse_exceptions e
				WHERE e.cargo_item_id = $1
				  AND e.warehouse_id = $2
				  AND e.status <> 'resolved'
			)`,
			cargoItemID,
			fromID,
		).Scan(&hasOpenException); err != nil {
			return empty, err
		}
		if hasOpenException {
			return empty, ErrCargoHasOpenException
		}

		ratio := 1.0
		if plannedQty > 0 {
			ratio = line.ShippedQuantity / plannedQty
		}
		usedWeight := weightKg * ratio
		usedVolume := volumeM3 * ratio
		totalWeightKg += usedWeight
		totalVolumeM3 += usedVolume
		metas = append(metas, lineMeta{
			TashqiBalanceID:   balanceID,
			CargoItemID:       cargoItemID,
			ZayavkaID:         zayavkaID,
			KirimItemID:       kirimItemID,
			Name:              name,
			Model:             model.String,
			MeasurementUnitID: measurementUnitID,
			Batch:             batch.String,
			TrackingID:        trackingID,
			UsedWeightKg:      usedWeight,
			UsedVolumeM3:      usedVolume,
			Shipped:           line.ShippedQuantity,
			AmountUSD:         line.AmountUSD,
			AmountCNY:         line.AmountCNY,
			TashqiQtyBefore:   quantity,
		})
		zayavkaIDs[zayavkaID] = struct{}{}
	}

	if totalWeightKg > request.MaxWeightKg+1e-6 {
		return empty, ErrWeightCapacityExceeded
	}
	if totalVolumeM3 > request.MaxVolumeM3+1e-6 {
		return empty, ErrVolumeCapacityExceeded
	}

	var transferID int64
	if err := tx.QueryRowContext(
		ctx,
		`INSERT INTO warehouse_transfers (
			from_warehouse_id, to_warehouse_id, agent_id, car_number, loading_date,
			expected_arrival_date, driver_name, truck_profile, max_weight_kg, max_volume_m3,
			amount_usd, extra_costs_usd, usd_cny_rate, amount_cny, extra_costs_cny, created_by,
			truck_id, driver_phone,
			agent_amount_usd, agent_amount_cny, agent_currency,
			declarant_agent_id, declarant_amount_usd, declarant_amount_cny, gps_device
		) VALUES ($1, $2, NULLIF($3, 0), $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NULLIF($17, 0), $18,
			$19, $20, $21, NULLIF($22, 0), $23, $24, $25)
		RETURNING id`,
		fromID,
		toID,
		agentID,
		carNumber,
		loadingDate,
		expectedArrivalDate,
		driverName,
		truckProfile,
		request.MaxWeightKg,
		request.MaxVolumeM3,
		amountUSD,
		extraCostsUSD,
		0.0,
		amountCNY,
		extraCostsCNY,
		createdBy,
		request.TruckID,
		strings.TrimSpace(request.DriverPhone),
		agentAmountUSD,
		agentAmountCNY,
		agentCur,
		declarantID,
		declarantAmountUSD,
		declarantAmountCNY,
		strings.TrimSpace(request.GPSDevice),
	).Scan(&transferID); err != nil {
		return empty, err
	}

	for i := range metas {
		meta := &metas[i]
		lineAmountCNY := meta.AmountCNY

		newTashqiQty := meta.TashqiQtyBefore - meta.Shipped
		if newTashqiQty < 0 {
			newTashqiQty = 0
		}
		tashqiStatus := models.WarehouseBalanceStatusOmborda
		if newTashqiQty <= 0 {
			tashqiStatus = models.WarehouseBalanceStatusChiqarilgan
			newTashqiQty = 0
		}
		if _, err := tx.ExecContext(
			ctx,
			`UPDATE warehouse_balance_items
			 SET quantity = $1, status = $2
			 WHERE id = $3`,
			newTashqiQty,
			tashqiStatus,
			meta.TashqiBalanceID,
		); err != nil {
			return empty, err
		}

		var transitBalanceID int64
		if err := tx.QueryRowContext(
			ctx,
			`INSERT INTO warehouse_balance_items (
				warehouse_id, cargo_item_id, kirim_item_id,
				name, model, quantity, measurement_unit_id, batch,
				zayavka_id, tracking_id, status
			) VALUES ($1, $2, $3, $4, NULLIF($5, ''), $6, NULLIF($7, 0), NULLIF($8, ''), $9, $10, $11)
			ON CONFLICT (warehouse_id, cargo_item_id) DO UPDATE
			SET quantity = warehouse_balance_items.quantity + EXCLUDED.quantity,
			    status = EXCLUDED.status
			RETURNING id`,
			transitWarehouseID,
			meta.CargoItemID,
			meta.KirimItemID,
			meta.Name,
			meta.Model,
			meta.Shipped,
			meta.MeasurementUnitID,
			meta.Batch,
			meta.ZayavkaID,
			meta.TrackingID,
			models.WarehouseBalanceStatusYoldaIchki,
		).Scan(&transitBalanceID); err != nil {
			return empty, err
		}
		meta.TransitBalanceID = transitBalanceID

		if _, err := tx.ExecContext(
			ctx,
			`INSERT INTO warehouse_transfer_lines (
				transfer_id, balance_item_id, cargo_item_id, zayavka_id, shipped_quantity,
				amount_usd, usd_cny_rate, amount_cny
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
			transferID,
			transitBalanceID,
			meta.CargoItemID,
			meta.ZayavkaID,
			meta.Shipped,
			meta.AmountUSD,
			0.0,
			lineAmountCNY,
		); err != nil {
			return empty, err
		}

		if err := r.addCargoCostDetailAndAggregateTx(
			ctx,
			tx,
			meta.CargoItemID,
			agentID,
			0,
			transferID,
			meta.Shipped,
			meta.AmountUSD,
			0,
			lineAmountCNY,
			meta.UsedWeightKg,
			meta.UsedVolumeM3,
		); err != nil {
			return empty, err
		}
	}

	for zayavkaID := range zayavkaIDs {
		if err := r.recalculateZayavkaWorkflowStatusTx(ctx, tx, zayavkaID); err != nil {
			return empty, err
		}
	}

	if amountUSD > 0.004 || amountCNY > 0.004 {
		if err := r.createWarehouseLedgerEntryTx(ctx, tx, models.WarehouseLedgerEntry{
			WarehouseID:         fromID,
			EntryType:           models.WarehouseLedgerEntryTypeTransferCharge,
			Direction:           models.WarehouseLedgerDirectionPlus,
			Currency:            omborCur,
			AmountUSD:           amountUSD,
			AmountCNY:           amountCNY,
			WarehouseTransferID: transferID,
			Comment:             carNumber,
			CreatedBy:           createdBy,
		}); err != nil {
			return empty, err
		}
	}

	if extraCostsUSD > 0.004 || extraCostsCNY > 0.004 {
		if _, err := tx.ExecContext(
			ctx,
			`INSERT INTO warehouse_transfer_extra_cost_entries (
				warehouse_transfer_id, amount_usd, amount_cny, usd_cny_rate, comment, created_by
			) VALUES ($1, $2, $3, $4, $5, NULLIF($6, 0))`,
			transferID,
			extraCostsUSD,
			extraCostsCNY,
			0.0,
			"Boshlang'ich qo'shimcha xarajat",
			createdBy,
		); err != nil {
			return empty, err
		}
	}

	// Yo'lkira (furalarga) va qo'shimcha to'lov agent qarzi emas: mijoz balansidan
	// to'g'ridan-to'g'ri ayriladi, tranzaksiyada fura raqami va sabab ko'rinadi.
	if err := r.chargeTransferFreightToReceiversTx(
		ctx, tx, transferID, carNumber, createdBy,
		agentAmountUSD, agentAmountCNY, extraCostsUSD, extraCostsCNY, "",
	); err != nil {
		return empty, err
	}

	// Tamojenniy deklarant to'lovi: deklarant agentining agent_ledger qarziga.
	if declarantID > 0 && (declarantAmountUSD > 0.004 || declarantAmountCNY > 0.004) {
		declarantCur := CurrencyUSD
		if declarantAmountCNY > 0.004 && declarantAmountUSD <= 0.004 {
			declarantCur = CurrencyCNY
		}
		if err := r.createAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
			AgentID:             declarantID,
			EntryType:           models.AgentLedgerEntryTypeTransferCharge,
			Direction:           models.AgentLedgerDirectionPlus,
			Currency:            declarantCur,
			AmountUSD:           declarantAmountUSD,
			AmountCNY:           declarantAmountCNY,
			WarehouseTransferID: transferID,
			Comment:             carNumber + " (deklarant)",
			CreatedBy:           createdBy,
		}); err != nil {
			return empty, err
		}
	}
	_ = agentCur
	_ = extraCur
	_ = omborCur

	if err := startGpsAssignmentTx(ctx, tx, request.GPSDevice, models.TruckTripKindTransfer, transferID); err != nil {
		return empty, err
	}

	if err := tx.Commit(); err != nil {
		return empty, err
	}

	return r.GetWarehouseTransferByID(ctx, transferID)
}

func (r *Repo) GetWarehouseTransferByID(ctx context.Context, id int64) (models.WarehouseTransfer, error) {
	var item models.WarehouseTransfer
	var loadingDate time.Time
	var expectedArrivalDate sql.NullTime
	var createdAt time.Time
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT t.id, t.from_warehouse_id, COALESCE(fw.name, ''),
		        t.to_warehouse_id, COALESCE(tw.name, ''),
		        COALESCE(t.agent_id, 0), COALESCE(a.name, ''),
		        t.car_number, t.loading_date, t.expected_arrival_date, COALESCE(t.driver_name, ''),
		        COALESCE(t.truck_profile, 'uzb'),
		        COALESCE(t.max_weight_kg, 0), COALESCE(t.max_volume_m3, 0),
		        COALESCE(t.amount_usd, 0), COALESCE(t.extra_costs_usd, 0),
		        COALESCE(t.usd_cny_rate, 0), COALESCE(t.amount_cny, 0), COALESCE(t.extra_costs_cny, 0),
		        t.status, COALESCE(t.created_by, 0), t.created_at,
		        COALESCE(t.declarant_agent_id, 0), COALESCE(da.name, ''),
		        COALESCE(t.declarant_amount_usd, 0), COALESCE(t.declarant_amount_cny, 0),
		        COALESCE(t.agent_amount_usd, 0), COALESCE(t.agent_amount_cny, 0), COALESCE(t.gps_device, '')
		 FROM warehouse_transfers t
		 LEFT JOIN warehouses fw ON fw.id = t.from_warehouse_id
		 LEFT JOIN warehouses tw ON tw.id = t.to_warehouse_id
		 LEFT JOIN agents a ON a.id = t.agent_id
		 LEFT JOIN agents da ON da.id = t.declarant_agent_id
		 WHERE t.id = $1`,
		id,
	).Scan(
		&item.ID,
		&item.FromWarehouseID,
		&item.FromWarehouseName,
		&item.ToWarehouseID,
		&item.ToWarehouseName,
		&item.AgentID,
		&item.AgentName,
		&item.CarNumber,
		&loadingDate,
		&expectedArrivalDate,
		&item.DriverName,
		&item.TruckProfile,
		&item.MaxWeightKg,
		&item.MaxVolumeM3,
		&item.AmountUSD,
		&item.ExtraCostsUSD,
		&item.UsdCnyRate,
		&item.AmountCNY,
		&item.ExtraCostsCNY,
		&item.Status,
		&item.CreatedBy,
		&createdAt,
		&item.DeclarantAgentID,
		&item.DeclarantAgentName,
		&item.DeclarantAmountUSD,
		&item.DeclarantAmountCNY,
		&item.AgentAmountUSD,
		&item.AgentAmountCNY,
		&item.GPSDevice,
	)
	if err != nil {
		return item, err
	}
	item.LoadingDate = loadingDate.Format("2006-01-02")
	item.ExpectedArrivalDate = formatOptionalDate(expectedArrivalDate)
	item.CreatedAt = createdAt.Format(time.RFC3339)

	lines, err := r.listTransferLines(ctx, id)
	if err != nil {
		return item, err
	}
	item.Lines = lines
	locked, lockErr := r.sourceHasActiveSettlement(ctx, 0, id)
	if lockErr != nil {
		return item, lockErr
	}
	item.ExtraCostsLocked = locked
	return item, nil
}

func (r *Repo) ListWarehouseTransferExtraCostEntries(
	ctx context.Context,
	transferID int64,
) ([]models.WarehouseTransferExtraCostEntry, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT e.id, e.warehouse_transfer_id, e.amount_usd, e.amount_cny, e.usd_cny_rate, e.comment,
		        COALESCE(e.created_by, 0), COALESCE(u.username, ''), e.created_at
		 FROM warehouse_transfer_extra_cost_entries e
		 LEFT JOIN users u ON u.id = e.created_by
		 WHERE e.warehouse_transfer_id = $1
		 ORDER BY e.created_at DESC, e.id DESC`,
		transferID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseTransferExtraCostEntry, 0)
	for rows.Next() {
		var item models.WarehouseTransferExtraCostEntry
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.WarehouseTransferID,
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

func (r *Repo) AddWarehouseTransferExtraCost(
	ctx context.Context,
	transferID int64,
	amountUSD float64,
	amountCNY float64,
	comment string,
	createdBy int64,
) (models.WarehouseTransfer, error) {
	amountUSD = roundMoney(amountUSD)
	amountCNY = roundMoney(amountCNY)
	comment = strings.TrimSpace(comment)
	if amountUSD < 0 || amountCNY < 0 || (amountUSD <= 0 && amountCNY <= 0) || comment == "" {
		return models.WarehouseTransfer{}, ErrInvalidTransfer
	}

	settings, err := r.GetChinaTruckSettings(ctx)
	if err != nil {
		return models.WarehouseTransfer{}, err
	}

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.WarehouseTransfer{}, err
	}
	defer tx.Rollback()

	var freightUSD float64
	var oldExtraUSD float64
	var usdCnyRate float64
	var maxWeightKg float64
	var maxVolumeM3 float64
	var chargeWarehouseID int64
	var carNumber string
	var declarantID int64
	var declarantUSD, declarantCNY float64
	err = tx.QueryRowContext(
		ctx,
		`SELECT amount_usd, extra_costs_usd, usd_cny_rate,
		        COALESCE(max_weight_kg, 0), COALESCE(max_volume_m3, 0),
		        COALESCE(from_warehouse_id, 0), car_number,
		        COALESCE(declarant_agent_id, 0), COALESCE(declarant_amount_usd, 0), COALESCE(declarant_amount_cny, 0)
		 FROM warehouse_transfers
		 WHERE id = $1
		 FOR UPDATE`,
		transferID,
	).Scan(&freightUSD, &oldExtraUSD, &usdCnyRate, &maxWeightKg, &maxVolumeM3, &chargeWarehouseID, &carNumber,
		&declarantID, &declarantUSD, &declarantCNY)
	if err != nil {
		return models.WarehouseTransfer{}, err
	}
	// Qo'shimcha to'lov faqat transferdagi deklarantga yoziladi.
	if declarantID <= 0 {
		return models.WarehouseTransfer{}, ErrInvalidTransfer
	}
	locked, err := r.sourceHasActiveSettlementTx(ctx, tx, 0, transferID)
	if err != nil {
		return models.WarehouseTransfer{}, err
	}
	if locked {
		return models.WarehouseTransfer{}, ErrExtraCostLocked
	}
	if usdCnyRate <= 0 {
		usdCnyRate = settings.UsdCnyRate
	}
	if usdCnyRate <= 0 {
		return models.WarehouseTransfer{}, ErrInvalidFxRate
	}
	if maxWeightKg <= 0 {
		maxWeightKg = settings.MaxWeightKg
	}
	if maxVolumeM3 <= 0 {
		maxVolumeM3 = settings.MaxVolumeM3
	}

	entryAmountCNY := amountCNY
	if entryAmountCNY <= 0 {
		entryAmountCNY = toCNY(amountUSD, usdCnyRate)
	}
	if _, err := tx.ExecContext(
		ctx,
		`INSERT INTO warehouse_transfer_extra_cost_entries (
			warehouse_transfer_id, amount_usd, amount_cny, usd_cny_rate, comment, created_by
		) VALUES ($1, $2, $3, $4, $5, NULLIF($6, 0))`,
		transferID,
		amountUSD,
		entryAmountCNY,
		usdCnyRate,
		"Deklarant: "+comment,
		createdBy,
	); err != nil {
		return models.WarehouseTransfer{}, err
	}

	if _, err := tx.ExecContext(
		ctx,
		`UPDATE warehouse_transfers
		 SET declarant_amount_usd = $1, declarant_amount_cny = $2
		 WHERE id = $3`,
		roundMoney(declarantUSD+amountUSD),
		roundMoney(declarantCNY+entryAmountCNY),
		transferID,
	); err != nil {
		return models.WarehouseTransfer{}, err
	}
	if err := r.reallocateWarehouseTransferCostsTx(
		ctx,
		tx,
		transferID,
		freightUSD,
		oldExtraUSD,
		usdCnyRate,
		maxWeightKg,
		maxVolumeM3,
		chargeWarehouseID,
		carNumber,
	); err != nil {
		return models.WarehouseTransfer{}, err
	}

	if err := tx.Commit(); err != nil {
		return models.WarehouseTransfer{}, err
	}
	return r.GetWarehouseTransferByID(ctx, transferID)
}

func (r *Repo) reallocateWarehouseTransferCostsTx(
	ctx context.Context,
	tx *sql.Tx,
	transferID int64,
	amountUSD float64,
	extraCostsUSD float64,
	usdCnyRate float64,
	maxWeightKg float64,
	maxVolumeM3 float64,
	chargeWarehouseID int64,
	carNumber string,
) error {
	rows, err := tx.QueryContext(
		ctx,
		`SELECT id, cargo_item_id, shipped_quantity, amount_usd, amount_cny, weight_kg, volume_m3
		 FROM cargo_unit_costs
		 WHERE warehouse_transfer_id = $1
		 ORDER BY id`,
		transferID,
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

	var amountCNY, agentAmountUSD, agentAmountCNY, extraCostsCNY, declarantUSD, declarantCNY float64
	if err := tx.QueryRowContext(ctx,
		`SELECT COALESCE(amount_cny, 0), COALESCE(agent_amount_usd, 0), COALESCE(agent_amount_cny, 0),
		        COALESCE(extra_costs_cny, 0), COALESCE(declarant_amount_usd, 0), COALESCE(declarant_amount_cny, 0)
		 FROM warehouse_transfers WHERE id = $1`,
		transferID,
	).Scan(&amountCNY, &agentAmountUSD, &agentAmountCNY, &extraCostsCNY, &declarantUSD, &declarantCNY); err != nil {
		return err
	}

	newTotalUSD := roundMoney(amountUSD + agentAmountUSD + extraCostsUSD + declarantUSD)
	newAmountsUSD := allocateAmountsByCW(weights, volumes, maxWeightKg, maxVolumeM3, newTotalUSD)
	newTotalCNY := roundMoney(amountCNY + agentAmountCNY + extraCostsCNY + declarantCNY)
	newAmountsCNY := allocateAmountsByCW(weights, volumes, maxWeightKg, maxVolumeM3, newTotalCNY)

	for i, row := range costs {
		newUSD := newAmountsUSD[i]
		newCNY := newAmountsCNY[i]
		unitCost := 0.0
		unitCostCNY := 0.0
		if row.ShippedQuantity > 0 {
			unitCost = newUSD / row.ShippedQuantity
			unitCostCNY = newCNY / row.ShippedQuantity
		}
		deltaUSD := roundMoney(newUSD - row.AmountUSD)
		deltaCNY := roundMoney(newCNY - row.AmountCNY)

		if _, err := tx.ExecContext(
			ctx,
			`UPDATE cargo_unit_costs
			 SET amount_usd = $1,
			     amount_cny = $2,
			     usd_cny_rate = $3,
			     unit_cost = $4,
			     unit_cost_cny = $5
			 WHERE id = $6`,
			newUSD,
			newCNY,
			usdCnyRate,
			unitCost,
			unitCostCNY,
			row.ID,
		); err != nil {
			return err
		}

		if _, err := tx.ExecContext(
			ctx,
			`UPDATE warehouse_transfer_lines
			 SET amount_usd = $1,
			     amount_cny = $2,
			     usd_cny_rate = $3
			 WHERE transfer_id = $4 AND cargo_item_id = $5`,
			newUSD,
			newCNY,
			usdCnyRate,
			transferID,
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
				     END,
				     avg_unit_cost_cny = CASE
				         WHEN quantity > 0 THEN (total_cost_cny + $2) / quantity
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

	if _, err := tx.ExecContext(
		ctx,
		`UPDATE warehouse_transfers
		 SET extra_costs_usd = $1,
		     extra_costs_cny = $2,
		     usd_cny_rate = $3
		 WHERE id = $4`,
		extraCostsUSD,
		extraCostsCNY,
		usdCnyRate,
		transferID,
	); err != nil {
		return err
	}

	// Ombor ledger faqat freight; qo'shimcha agentda.
	chargeUSD := amountUSD
	chargeCNY := amountCNY
	whCur := CurrencyUSD
	if chargeCNY > 0.004 && chargeUSD <= 0.004 {
		whCur = CurrencyCNY
	}
	result, err := tx.ExecContext(
		ctx,
		`UPDATE warehouse_ledger_entries
		 SET amount_usd = $1,
		     amount_cny = $2,
		     usd_cny_rate = $3,
		     currency = $4
		 WHERE warehouse_transfer_id = $5 AND entry_type = $6 AND voided_at IS NULL`,
		chargeUSD,
		chargeCNY,
		0.0,
		whCur,
		transferID,
		models.WarehouseLedgerEntryTypeTransferCharge,
	)
	if err != nil {
		return err
	}
	affected, _ := result.RowsAffected()
	if affected == 0 && (chargeUSD > 0.004 || chargeCNY > 0.004) && chargeWarehouseID > 0 {
		if err := r.createWarehouseLedgerEntryTx(ctx, tx, models.WarehouseLedgerEntry{
			WarehouseID:         chargeWarehouseID,
			EntryType:           models.WarehouseLedgerEntryTypeTransferCharge,
			Direction:           models.WarehouseLedgerDirectionPlus,
			Currency:            whCur,
			AmountUSD:           chargeUSD,
			AmountCNY:           chargeCNY,
			WarehouseTransferID: transferID,
			Comment:             carNumber,
		}); err != nil {
			return err
		}
	}

	// Deklarant to'lovi deklarant agentining qarzida (agent_ledger) aks etadi.
	var declarantAgentID int64
	_ = tx.QueryRowContext(ctx,
		`SELECT COALESCE(declarant_agent_id, 0) FROM warehouse_transfers WHERE id = $1`, transferID,
	).Scan(&declarantAgentID)
	if declarantAgentID > 0 && (declarantUSD > 0.004 || declarantCNY > 0.004) {
		agCur := CurrencyUSD
		if declarantCNY > 0.004 && declarantUSD <= 0.004 {
			agCur = CurrencyCNY
		}
		res, err := tx.ExecContext(ctx,
			`UPDATE agent_ledger_entries
			 SET currency = $1, amount_usd = $2, amount_cny = $3, usd_cny_rate = 0
			 WHERE warehouse_transfer_id = $4 AND entry_type = $5 AND agent_id = $6 AND voided_at IS NULL`,
			agCur, declarantUSD, declarantCNY, transferID, models.AgentLedgerEntryTypeTransferCharge, declarantAgentID,
		)
		if err != nil {
			return err
		}
		if n, _ := res.RowsAffected(); n == 0 {
			if err := r.createAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
				AgentID:             declarantAgentID,
				EntryType:           models.AgentLedgerEntryTypeTransferCharge,
				Direction:           models.AgentLedgerDirectionPlus,
				Currency:            agCur,
				AmountUSD:           declarantUSD,
				AmountCNY:           declarantCNY,
				WarehouseTransferID: transferID,
				Comment:             carNumber + " (deklarant)",
			}); err != nil {
				return err
			}
		}
	}
	return nil
}

func (r *Repo) listTransferLines(ctx context.Context, transferID int64) ([]models.WarehouseTransferLine, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT tl.id, tl.transfer_id, tl.balance_item_id, tl.cargo_item_id, tl.zayavka_id,
		        COALESCE(z.general_name, ''),
		        COALESCE(z.receiver_id, 0), COALESCE(recv.name, ''),
		        COALESCE(c.name, b.name, ''),
		        COALESCE(c.model, b.model, ''),
		        COALESCE(mu.short_name, mu.name, ''),
		        COALESCE(c.batch, b.batch, ''),
		        tl.shipped_quantity, tl.received_quantity, tl.accepted_quantity, tl.rejected_quantity,
		        GREATEST(tl.shipped_quantity - tl.received_quantity, 0),
		        tl.is_complete
		 FROM warehouse_transfer_lines tl
		 LEFT JOIN zayavkas z ON z.id = tl.zayavka_id
		 LEFT JOIN receivers recv ON recv.id = z.receiver_id
		 LEFT JOIN zayavka_cargo_items c ON c.id = tl.cargo_item_id
		 LEFT JOIN warehouse_balance_items b ON b.id = tl.balance_item_id
		 LEFT JOIN measurement_units mu ON mu.id = COALESCE(c.measurement_unit_id, b.measurement_unit_id)
		 WHERE tl.transfer_id = $1
		 ORDER BY tl.id`,
		transferID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseTransferLine, 0)
	for rows.Next() {
		var item models.WarehouseTransferLine
		if err := rows.Scan(
			&item.ID,
			&item.TransferID,
			&item.BalanceItemID,
			&item.CargoItemID,
			&item.ZayavkaID,
			&item.ZayavkaName,
			&item.ReceiverID,
			&item.ReceiverName,
			&item.Name,
			&item.Model,
			&item.MeasurementUnit,
			&item.Batch,
			&item.ShippedQuantity,
			&item.ReceivedQuantity,
			&item.AcceptedQuantity,
			&item.RejectedQuantity,
			&item.RemainingQuantity,
			&item.IsComplete,
		); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (r *Repo) ListPendingWarehouseTransfers(
	ctx context.Context,
	toWarehouseID int64,
) ([]models.WarehouseTransfer, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT t.id, t.from_warehouse_id, COALESCE(fw.name, ''),
		        t.to_warehouse_id, COALESCE(tw.name, ''),
		        t.car_number, t.loading_date, COALESCE(t.driver_name, ''),
		        t.status, COALESCE(t.created_by, 0), t.created_at,
		        tl.id, tl.balance_item_id, tl.cargo_item_id, tl.zayavka_id,
		        COALESCE(z.general_name, ''),
		        COALESCE(c.name, b.name, ''),
		        COALESCE(c.model, b.model, ''),
		        COALESCE(mu.short_name, mu.name, ''),
		        COALESCE(c.batch, b.batch, ''),
		        tl.shipped_quantity, tl.received_quantity,
		        tl.accepted_quantity, tl.rejected_quantity,
		        GREATEST(tl.shipped_quantity - tl.received_quantity, 0),
		        tl.is_complete
		 FROM warehouse_transfers t
		 JOIN warehouse_transfer_lines tl ON tl.transfer_id = t.id
		 LEFT JOIN warehouses fw ON fw.id = t.from_warehouse_id
		 LEFT JOIN warehouses tw ON tw.id = t.to_warehouse_id
		 LEFT JOIN zayavkas z ON z.id = tl.zayavka_id
		 LEFT JOIN zayavka_cargo_items c ON c.id = tl.cargo_item_id
		 LEFT JOIN warehouse_balance_items b ON b.id = tl.balance_item_id
		 LEFT JOIN measurement_units mu ON mu.id = COALESCE(c.measurement_unit_id, b.measurement_unit_id)
		 WHERE t.to_warehouse_id = $1
		   AND t.status IN ('in_transit', 'partially_received')
		 ORDER BY t.created_at DESC, t.id DESC, tl.id`,
		toWarehouseID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseTransfer, 0)
	itemIndexes := make(map[int64]int)
	for rows.Next() {
		var item models.WarehouseTransfer
		var line models.WarehouseTransferLine
		var loadingDate time.Time
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.FromWarehouseID,
			&item.FromWarehouseName,
			&item.ToWarehouseID,
			&item.ToWarehouseName,
			&item.CarNumber,
			&loadingDate,
			&item.DriverName,
			&item.Status,
			&item.CreatedBy,
			&createdAt,
			&line.ID,
			&line.BalanceItemID,
			&line.CargoItemID,
			&line.ZayavkaID,
			&line.ZayavkaName,
			&line.Name,
			&line.Model,
			&line.MeasurementUnit,
			&line.Batch,
			&line.ShippedQuantity,
			&line.ReceivedQuantity,
			&line.AcceptedQuantity,
			&line.RejectedQuantity,
			&line.RemainingQuantity,
			&line.IsComplete,
		); err != nil {
			return nil, err
		}
		index, ok := itemIndexes[item.ID]
		if !ok {
			item.LoadingDate = loadingDate.Format("2006-01-02")
			item.CreatedAt = createdAt.Format(time.RFC3339)
			item.Lines = make([]models.WarehouseTransferLine, 0)
			items = append(items, item)
			index = len(items) - 1
			itemIndexes[item.ID] = index
		}
		line.TransferID = item.ID
		items[index].Lines = append(items[index].Lines, line)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

func (r *Repo) ListInTransitWarehouseTransfers(ctx context.Context) ([]models.WarehouseTransfer, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT t.id, t.from_warehouse_id, COALESCE(fw.name, ''),
		        t.to_warehouse_id, COALESCE(tw.name, ''),
		        COALESCE(t.agent_id, 0), COALESCE(a.name, ''),
		        t.car_number, t.loading_date, t.expected_arrival_date, COALESCE(t.driver_name, ''),
		        t.status, COALESCE(t.created_by, 0), t.created_at,
		        tl.id, tl.balance_item_id, tl.cargo_item_id, tl.zayavka_id,
		        COALESCE(z.general_name, ''),
		        COALESCE(c.name, b.name, ''),
		        COALESCE(c.model, b.model, ''),
		        COALESCE(mu.short_name, mu.name, ''),
		        COALESCE(c.batch, b.batch, ''),
		        tl.shipped_quantity, tl.received_quantity,
		        tl.accepted_quantity, tl.rejected_quantity,
		        GREATEST(tl.shipped_quantity - tl.received_quantity, 0),
		        tl.is_complete
		 FROM warehouse_transfers t
		 JOIN warehouse_transfer_lines tl ON tl.transfer_id = t.id
		 LEFT JOIN warehouses fw ON fw.id = t.from_warehouse_id
		 LEFT JOIN warehouses tw ON tw.id = t.to_warehouse_id
		 LEFT JOIN agents a ON a.id = t.agent_id
		 LEFT JOIN zayavkas z ON z.id = tl.zayavka_id
		 LEFT JOIN zayavka_cargo_items c ON c.id = tl.cargo_item_id
		 LEFT JOIN warehouse_balance_items b ON b.id = tl.balance_item_id
		 LEFT JOIN measurement_units mu ON mu.id = COALESCE(c.measurement_unit_id, b.measurement_unit_id)
		 WHERE t.status IN ('in_transit', 'partially_received')
		 ORDER BY t.created_at DESC, t.id DESC, tl.id`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.WarehouseTransfer, 0)
	itemIndexes := make(map[int64]int)
	for rows.Next() {
		var item models.WarehouseTransfer
		var line models.WarehouseTransferLine
		var loadingDate time.Time
		var expectedArrivalDate sql.NullTime
		var createdAt time.Time
		if err := rows.Scan(
			&item.ID,
			&item.FromWarehouseID,
			&item.FromWarehouseName,
			&item.ToWarehouseID,
			&item.ToWarehouseName,
			&item.AgentID,
			&item.AgentName,
			&item.CarNumber,
			&loadingDate,
			&expectedArrivalDate,
			&item.DriverName,
			&item.Status,
			&item.CreatedBy,
			&createdAt,
			&line.ID,
			&line.BalanceItemID,
			&line.CargoItemID,
			&line.ZayavkaID,
			&line.ZayavkaName,
			&line.Name,
			&line.Model,
			&line.MeasurementUnit,
			&line.Batch,
			&line.ShippedQuantity,
			&line.ReceivedQuantity,
			&line.AcceptedQuantity,
			&line.RejectedQuantity,
			&line.RemainingQuantity,
			&line.IsComplete,
		); err != nil {
			return nil, err
		}
		index, ok := itemIndexes[item.ID]
		if !ok {
			item.LoadingDate = loadingDate.Format("2006-01-02")
			item.ExpectedArrivalDate = formatOptionalDate(expectedArrivalDate)
			item.CreatedAt = createdAt.Format(time.RFC3339)
			item.Lines = make([]models.WarehouseTransferLine, 0)
			items = append(items, item)
			index = len(items) - 1
			itemIndexes[item.ID] = index
		}
		line.TransferID = item.ID
		items[index].Lines = append(items[index].Lines, line)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

func (r *Repo) TransferExists(ctx context.Context, id int64) (bool, error) {
	var exists bool
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT EXISTS (SELECT 1 FROM warehouse_transfers WHERE id = $1)`,
		id,
	).Scan(&exists)
	return exists, err
}

func (r *Repo) AcceptWarehouseTransferKirim(
	ctx context.Context,
	toWarehouseID int64,
	request models.AcceptWarehouseTransferKirimRequest,
	acceptedBy int64,
) error {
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

	var lineID int64
	var transferID int64
	var balanceItemID int64
	var cargoItemID int64
	var zayavkaID int64
	var shipped float64
	var received float64
	var acceptedTotal float64
	var rejectedTotal float64
	var isComplete bool
	var transferToID int64
	var transferAgentID int64
	var name string
	var model sql.NullString
	var measurementUnitID sql.NullInt64
	var batch sql.NullString
	var trackingID sql.NullInt64
	var balanceQty float64
	var balanceStatus string
	var balanceWarehouseType string
	var username string

	err = tx.QueryRowContext(
		ctx,
		`SELECT tl.id, tl.transfer_id, tl.balance_item_id, tl.cargo_item_id, tl.zayavka_id,
		        tl.shipped_quantity, tl.received_quantity, tl.accepted_quantity, tl.rejected_quantity,
		        tl.is_complete, t.to_warehouse_id, COALESCE(t.agent_id, 0),
		        COALESCE(c.name, b.name, ''),
		        COALESCE(c.model, b.model),
		        COALESCE(c.measurement_unit_id, b.measurement_unit_id),
		        COALESCE(c.batch, b.batch),
		        b.tracking_id,
		        b.quantity,
		        b.status,
		        COALESCE(w.warehouse_type, ''),
		        COALESCE(u.username, '')
		 FROM warehouse_transfer_lines tl
		 JOIN warehouse_transfers t ON t.id = tl.transfer_id
		 JOIN warehouse_balance_items b ON b.id = tl.balance_item_id
		 JOIN warehouses w ON w.id = b.warehouse_id
		 LEFT JOIN zayavka_cargo_items c ON c.id = tl.cargo_item_id
		 LEFT JOIN users u ON u.id = $2
		 WHERE tl.id = $1
		 FOR UPDATE OF tl, b`,
		request.TransferLineID,
		acceptedBy,
	).Scan(
		&lineID,
		&transferID,
		&balanceItemID,
		&cargoItemID,
		&zayavkaID,
		&shipped,
		&received,
		&acceptedTotal,
		&rejectedTotal,
		&isComplete,
		&transferToID,
		&transferAgentID,
		&name,
		&model,
		&measurementUnitID,
		&batch,
		&trackingID,
		&balanceQty,
		&balanceStatus,
		&balanceWarehouseType,
		&username,
	)
	if err != nil {
		return err
	}
	if transferToID != toWarehouseID {
		return ErrInvalidTransferWarehouse
	}
	if isComplete {
		return ErrTransferLineComplete
	}

	remaining := shipped - received
	if receivedQuantity > remaining {
		return ErrInvalidKirimQuantities
	}

	newReceived := received + receivedQuantity
	newAccepted := acceptedTotal + acceptedQuantity
	newRejected := rejectedTotal + rejectedQuantity
	lineComplete := newReceived >= shipped

	if _, err := tx.ExecContext(
		ctx,
		`UPDATE warehouse_transfer_lines
		 SET received_quantity = $1,
		     accepted_quantity = $2,
		     rejected_quantity = $3,
		     is_complete = $4
		 WHERE id = $5`,
		newReceived,
		newAccepted,
		newRejected,
		lineComplete,
		lineID,
	); err != nil {
		return err
	}
	if err := markTripArrivedTx(ctx, tx, models.TruckTripKindTransfer, transferID); err != nil {
		return err
	}

	var ichkiKirimID int64
	if err := tx.QueryRowContext(
		ctx,
		`INSERT INTO warehouse_kirim_items (
			warehouse_id, cargo_item_id, tracking_id, accepted_by,
			planned_quantity, shipped_quantity, accepted_quantity, rejected_quantity, is_complete
		) VALUES (
			$1, $2, $3, $4, $5,
			(
				SELECT COALESCE(SUM(tl2.shipped_quantity), $6)
				FROM warehouse_transfer_lines tl2
				JOIN warehouse_transfers t2 ON t2.id = tl2.transfer_id
				WHERE t2.to_warehouse_id = $1 AND tl2.cargo_item_id = $2
			),
			$7, $8, FALSE
		)
		ON CONFLICT (warehouse_id, cargo_item_id) DO UPDATE
		SET planned_quantity = GREATEST(warehouse_kirim_items.planned_quantity, EXCLUDED.planned_quantity),
		    shipped_quantity = EXCLUDED.shipped_quantity,
		    accepted_quantity = warehouse_kirim_items.accepted_quantity + EXCLUDED.accepted_quantity,
		    rejected_quantity = warehouse_kirim_items.rejected_quantity + EXCLUDED.rejected_quantity,
		    is_complete = (
		        warehouse_kirim_items.accepted_quantity + EXCLUDED.accepted_quantity
		        + warehouse_kirim_items.rejected_quantity + EXCLUDED.rejected_quantity
		        >= EXCLUDED.shipped_quantity
		    ),
		    accepted_by = EXCLUDED.accepted_by,
		    accepted_at = NOW()
		RETURNING id`,
		toWarehouseID,
		cargoItemID,
		trackingID,
		acceptedBy,
		shipped,
		shipped,
		acceptedQuantity,
		rejectedQuantity,
	).Scan(&ichkiKirimID); err != nil {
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
			SET quantity = warehouse_balance_items.quantity + EXCLUDED.quantity,
			    status = 'omborda'`,
			toWarehouseID,
			cargoItemID,
			ichkiKirimID,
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

		newBalanceQty := balanceQty - acceptedQuantity
		if newBalanceQty < 0 {
			newBalanceQty = 0
		}
		newBalanceStatus := models.WarehouseBalanceStatusYoldaIchki
		if newBalanceQty <= 0 {
			newBalanceStatus = models.WarehouseBalanceStatusChiqarilgan
			newBalanceQty = 0
		} else if balanceWarehouseType != models.WarehouseTypeTranzit {
			var stillInTransit float64
			_ = tx.QueryRowContext(
				ctx,
				`SELECT COALESCE(SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0)), 0)
				 FROM warehouse_transfer_lines tl
				 WHERE tl.balance_item_id = $1 AND tl.is_complete = FALSE AND tl.id <> $2`,
				balanceItemID,
				lineID,
			).Scan(&stillInTransit)
			lineRemaining := shipped - newReceived
			if stillInTransit+lineRemaining <= 0 {
				newBalanceStatus = models.WarehouseBalanceStatusOmborda
			}
		}

		if _, err := tx.ExecContext(
			ctx,
			`UPDATE warehouse_balance_items
			 SET quantity = $1, status = $2
			 WHERE id = $3`,
			newBalanceQty,
			newBalanceStatus,
			balanceItemID,
		); err != nil {
			return err
		}
	} else if lineComplete {
		var stillInTransit float64
		_ = tx.QueryRowContext(
			ctx,
			`SELECT COALESCE(SUM(GREATEST(tl.shipped_quantity - tl.received_quantity, 0)), 0)
			 FROM warehouse_transfer_lines tl
			 WHERE tl.balance_item_id = $1 AND tl.is_complete = FALSE AND tl.id <> $2`,
			balanceItemID,
			lineID,
		).Scan(&stillInTransit)
		newStatus := models.WarehouseBalanceStatusOmborda
		if balanceWarehouseType == models.WarehouseTypeTranzit {
			if balanceQty > 0 {
				newStatus = models.WarehouseBalanceStatusYoldaIchki
			} else {
				newStatus = models.WarehouseBalanceStatusChiqarilgan
			}
		} else if stillInTransit > 0 {
			newStatus = models.WarehouseBalanceStatusYoldaIchki
		}
		if _, err := tx.ExecContext(
			ctx,
			`UPDATE warehouse_balance_items SET status = $1 WHERE id = $2`,
			newStatus,
			balanceItemID,
		); err != nil {
			return err
		}
	}

	// Create GRN for audit + exceptions
	var grnID int64
	if err := tx.QueryRowContext(
		ctx,
		`INSERT INTO warehouse_grn (warehouse_id, zayavka_id, tracking_id, created_by)
		 VALUES ($1, $2, $3, $4)
		 RETURNING id`,
		toWarehouseID,
		zayavkaID,
		trackingID,
		acceptedBy,
	).Scan(&grnID); err != nil {
		return err
	}

	var grnLineID int64
	if err := tx.QueryRowContext(
		ctx,
		`INSERT INTO warehouse_grn_lines (
			grn_id, cargo_item_id, planned_quantity, shipped_quantity,
			received_quantity, accepted_quantity, rejected_quantity,
			exception_code, comment
		) VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, ''), NULLIF($9, ''))
		RETURNING id`,
		grnID,
		cargoItemID,
		shipped,
		shipped,
		receivedQuantity,
		acceptedQuantity,
		rejectedQuantity,
		exceptionCode,
		comment,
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
			toWarehouseID,
			zayavkaID,
			cargoItemID,
			exceptionCode,
			rejectedQuantity,
			amountUSD,
			usdCnyRate,
			amountCNY,
			comment,
			acceptedBy,
			username,
		).Scan(&exceptionID); err != nil {
			return err
		}
		if transferAgentID > 0 {
			if err := r.createAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
				AgentID:              transferAgentID,
				EntryType:            models.AgentLedgerEntryTypeWarehouseExceptionCharge,
				Direction:            models.AgentLedgerDirectionMinus,
				AmountUSD:            amountUSD,
				UsdCnyRate:           usdCnyRate,
				AmountCNY:            amountCNY,
				TrackingID:           trackingID.Int64,
				WarehouseExceptionID: exceptionID,
				WarehouseTransferID:  transferID,
				ZayavkaID:            zayavkaID,
				Comment:              comment,
				CreatedBy:            acceptedBy,
			}); err != nil {
				return err
			}
		}
	}

	// Update transfer header status
	var incompleteCount int
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COUNT(*) FROM warehouse_transfer_lines
		 WHERE transfer_id = $1 AND is_complete = FALSE`,
		transferID,
	).Scan(&incompleteCount); err != nil {
		return err
	}
	transferStatus := models.TransferStatusPartiallyReceived
	if incompleteCount == 0 {
		transferStatus = models.TransferStatusReceived
	}
	if _, err := tx.ExecContext(
		ctx,
		`UPDATE warehouse_transfers SET status = $1 WHERE id = $2`,
		transferStatus,
		transferID,
	); err != nil {
		return err
	}

	if err := r.recalculateZayavkaWorkflowStatusTx(ctx, tx, zayavkaID); err != nil {
		return err
	}

	return tx.Commit()
}

// splitByWeights: total ni og'irliklar bo'yicha bo'ladi; qoldiq oxirgisiga (yig'indi aniq saqlanadi).
func splitByWeights(total float64, weights []float64) []float64 {
	out := make([]float64, len(weights))
	var sum float64
	for _, w := range weights {
		sum += w
	}
	if len(weights) == 0 || sum <= 0 {
		return out
	}
	var given float64
	for i, w := range weights {
		if i == len(weights)-1 {
			out[i] = roundMoney(total - given)
			break
		}
		out[i] = roundMoney(total * w / sum)
		given += out[i]
	}
	return out
}

// chargeTransferFreightToReceiversTx: yo'lkira va qo'shimcha to'lovni transferdagi mijozlar
// balansidan yuk ulushi bo'yicha ayiradi (receiver_cross_settle, tomon = agent).
func (r *Repo) chargeTransferFreightToReceiversTx(
	ctx context.Context, tx *sql.Tx, transferID int64, carNumber string, createdBy int64,
	freightUSD, freightCNY, extraUSD, extraCNY float64, extraNote string,
) error {
	if freightUSD <= 0.004 && freightCNY <= 0.004 && extraUSD <= 0.004 && extraCNY <= 0.004 {
		return nil
	}
	rows, err := tx.QueryContext(ctx,
		`SELECT rz.receiver_id, MIN(tl.zayavka_id), SUM(tl.amount_usd), SUM(tl.amount_cny)
		 FROM warehouse_transfer_lines tl
		 JOIN zayavkas rz ON rz.id = tl.zayavka_id
		 WHERE tl.transfer_id = $1 AND rz.receiver_id IS NOT NULL
		 GROUP BY rz.receiver_id
		 ORDER BY MIN(tl.zayavka_id), rz.receiver_id`, transferID)
	if err != nil {
		return err
	}
	type recv struct {
		ID, ZayavkaID int64
		USD, CNY      float64
	}
	var list []recv
	for rows.Next() {
		var x recv
		if err := rows.Scan(&x.ID, &x.ZayavkaID, &x.USD, &x.CNY); err != nil {
			rows.Close()
			return err
		}
		list = append(list, x)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()
	if len(list) == 0 {
		return nil
	}
	usdW := make([]float64, len(list))
	cnyW := make([]float64, len(list))
	for i, x := range list {
		usdW[i], cnyW[i] = x.USD, x.CNY
	}
	const extraReason = "qo'shimcha to'lov (furalarga)"
	parts := []struct {
		usd, cny float64
		reason   string
	}{
		{freightUSD, freightCNY, "yo'lkira to'lovi (furalarga)"},
		{extraUSD, extraCNY, extraReason},
	}
	for _, part := range parts {
		usdShares := splitByWeights(part.usd, usdW)
		cnyShares := splitByWeights(part.cny, cnyW)
		comment := "Fura " + carNumber + " — " + part.reason
		if part.reason == extraReason && strings.TrimSpace(extraNote) != "" {
			comment = "Fura " + carNumber + " — qo'shimcha to'lov: " + strings.TrimSpace(extraNote)
		}
		for i, x := range list {
			for _, lane := range []moneyLane{{false, usdShares[i]}, {true, cnyShares[i]}} {
				if _, err := r.insertReceiverCrossSettleTx(
					ctx, tx, x.ID, 0, transferID, x.ZayavkaID, 0,
					models.CashSettleSideAgent, lane.inCNY, lane.amount, 0, comment, createdBy,
				); err != nil {
					return err
				}
			}
		}
	}
	return nil
}

// AddWarehouseTransferFuraCost: fura uchun qo'shimcha to'lov. Yuk tannarxiga qo'shiladi va
// transferdagi mijozlar balansidan yuk ulushi bo'yicha yechiladi (agent qarzi yozilmaydi).
func (r *Repo) AddWarehouseTransferFuraCost(
	ctx context.Context,
	transferID int64,
	amountUSD, amountCNY float64,
	comment string,
	createdBy int64,
) (models.WarehouseTransfer, error) {
	amountUSD = roundMoney(amountUSD)
	amountCNY = roundMoney(amountCNY)
	comment = strings.TrimSpace(comment)
	if amountUSD < 0 || amountCNY < 0 || (amountUSD <= 0 && amountCNY <= 0) || comment == "" {
		return models.WarehouseTransfer{}, ErrInvalidTransfer
	}
	settings, err := r.GetChinaTruckSettings(ctx)
	if err != nil {
		return models.WarehouseTransfer{}, err
	}
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.WarehouseTransfer{}, err
	}
	defer tx.Rollback()

	var freightUSD, oldExtraUSD, oldExtraCNY, usdCnyRate, maxWeightKg, maxVolumeM3 float64
	var chargeWarehouseID int64
	var carNumber string
	if err := tx.QueryRowContext(
		ctx,
		`SELECT amount_usd, extra_costs_usd, COALESCE(extra_costs_cny, 0), usd_cny_rate,
		        COALESCE(max_weight_kg, 0), COALESCE(max_volume_m3, 0),
		        COALESCE(from_warehouse_id, 0), car_number
		 FROM warehouse_transfers
		 WHERE id = $1
		 FOR UPDATE`,
		transferID,
	).Scan(&freightUSD, &oldExtraUSD, &oldExtraCNY, &usdCnyRate, &maxWeightKg, &maxVolumeM3, &chargeWarehouseID, &carNumber); err != nil {
		return models.WarehouseTransfer{}, err
	}
	locked, err := r.sourceHasActiveSettlementTx(ctx, tx, 0, transferID)
	if err != nil {
		return models.WarehouseTransfer{}, err
	}
	if locked {
		return models.WarehouseTransfer{}, ErrExtraCostLocked
	}
	if usdCnyRate <= 0 {
		usdCnyRate = settings.UsdCnyRate
	}
	if usdCnyRate <= 0 {
		return models.WarehouseTransfer{}, ErrInvalidFxRate
	}
	if maxWeightKg <= 0 {
		maxWeightKg = settings.MaxWeightKg
	}
	if maxVolumeM3 <= 0 {
		maxVolumeM3 = settings.MaxVolumeM3
	}

	if _, err := tx.ExecContext(
		ctx,
		`INSERT INTO warehouse_transfer_extra_cost_entries (
			warehouse_transfer_id, amount_usd, amount_cny, usd_cny_rate, comment, created_by
		) VALUES ($1, $2, $3, $4, $5, NULLIF($6, 0))`,
		transferID, amountUSD, amountCNY, usdCnyRate, "Fura: "+comment, createdBy,
	); err != nil {
		return models.WarehouseTransfer{}, err
	}
	// reallocate extra_costs_cny ni DB dan o'qiydi, shuning uchun avval yangilanadi.
	if _, err := tx.ExecContext(
		ctx,
		`UPDATE warehouse_transfers SET extra_costs_cny = $1 WHERE id = $2`,
		roundMoney(oldExtraCNY+amountCNY), transferID,
	); err != nil {
		return models.WarehouseTransfer{}, err
	}
	if err := r.reallocateWarehouseTransferCostsTx(
		ctx, tx, transferID, freightUSD, roundMoney(oldExtraUSD+amountUSD),
		usdCnyRate, maxWeightKg, maxVolumeM3, chargeWarehouseID, carNumber,
	); err != nil {
		return models.WarehouseTransfer{}, err
	}
	if err := r.chargeTransferFreightToReceiversTx(
		ctx, tx, transferID, carNumber, createdBy, 0, 0, amountUSD, amountCNY, comment,
	); err != nil {
		return models.WarehouseTransfer{}, err
	}
	if err := tx.Commit(); err != nil {
		return models.WarehouseTransfer{}, err
	}
	return r.GetWarehouseTransferByID(ctx, transferID)
}
