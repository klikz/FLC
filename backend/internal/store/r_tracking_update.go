package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sort"
	"strings"

	"logistics-backend/internal/models"
)

var (
	// ErrTrackingEditLocked: tracking yuklari omborga qabul qilingan — o'zgartirib bo'lmaydi.
	ErrTrackingEditLocked = errors.New("tracking edit locked")
	// ErrTrackingMoneyLocked: tracking bo'yicha to'lov qilingan — summa/yuk/agentni o'zgartirib bo'lmaydi.
	ErrTrackingMoneyLocked = errors.New("tracking money locked")
)

// trackingReceivedTx: tracking yuklaridan birortasi omborga (kirim orqali) qabul qilinganmi.
// Qabul qilingandan keyin tracking'ni o'zgartirish taqiqlanadi.
func trackingReceivedTx(ctx context.Context, q interface {
	QueryRowContext(context.Context, string, ...any) *sql.Row
}, trackingID int64) (bool, error) {
	var received bool
	err := q.QueryRowContext(
		ctx,
		`SELECT EXISTS (SELECT 1 FROM warehouse_kirim_items
		                 WHERE tracking_id = $1 AND accepted_quantity + rejected_quantity > 0)
		     OR EXISTS (SELECT 1 FROM warehouse_grn WHERE tracking_id = $1)
		     OR EXISTS (SELECT 1 FROM warehouse_balance_items WHERE tracking_id = $1)`,
		trackingID,
	).Scan(&received)
	return received, err
}

// TrackingEditLocked: detail sahifasida "Tahrirlash" tugmasini ko'rsatish uchun.
func (r *Repo) TrackingEditLocked(ctx context.Context, trackingID int64) (bool, error) {
	return trackingReceivedTx(ctx, r.store.db, trackingID)
}

// UpdateTracking: tracking'ning barcha maydonlarini qayta yozadi. Eski yuk qatorlari va
// tannarx ulushlari bekor qilinadi, yangilari yaratish bilan bir xil qoidalar bo'yicha yoziladi.
// keepMoney=true bo'lsa (summani ko'ra olmaydigan foydalanuvchi) summalar o'zgarmaydi.
func (r *Repo) UpdateTracking(
	ctx context.Context,
	trackingID int64,
	request models.CreateTrackingRequest,
	keepMoney bool,
	updatedBy int64,
) (models.Tracking, error) {
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.Tracking{}, err
	}
	defer tx.Rollback()

	var old struct {
		AgentID        int64
		WarehouseID    int64
		AmountUSD      float64
		AmountCNY      float64
		ExtraUSD       float64
		ExtraCNY       float64
		AgentAmountUSD float64
		AgentAmountCNY float64
		Currency       string
		GPSDevice      string
	}
	if err := tx.QueryRowContext(
		ctx,
		`SELECT COALESCE(agent_id, 0), COALESCE(warehouse_id, 0),
		        COALESCE(amount_usd, 0), COALESCE(amount_cny, 0),
		        COALESCE(extra_costs_usd, 0), COALESCE(extra_costs_cny, 0),
		        COALESCE(agent_amount_usd, 0), COALESCE(agent_amount_cny, 0),
		        COALESCE(currency, ''), COALESCE(gps_device, '')
		 FROM trackings
		 WHERE id = $1
		 FOR UPDATE`,
		trackingID,
	).Scan(
		&old.AgentID, &old.WarehouseID, &old.AmountUSD, &old.AmountCNY,
		&old.ExtraUSD, &old.ExtraCNY, &old.AgentAmountUSD, &old.AgentAmountCNY, &old.Currency,
		&old.GPSDevice,
	); err != nil {
		return models.Tracking{}, err
	}

	received, err := trackingReceivedTx(ctx, tx, trackingID)
	if err != nil {
		return models.Tracking{}, err
	}
	if received {
		return models.Tracking{}, ErrTrackingEditLocked
	}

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
		`SELECT warehouse_type FROM warehouses WHERE id = $1 AND deleted_at IS NULL`,
		request.WarehouseID,
	).Scan(&warehouseType); err != nil {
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

	// Ombor summasi (eski tracking'larda bo'lishi mumkin) tahrirda o'zgarmaydi.
	amountUSD, amountCNY := old.AmountUSD, old.AmountCNY
	var extraUSD, extraCNY, agentUSD, agentCNY float64
	agentCur := CurrencyUSD
	if keepMoney {
		extraUSD, extraCNY = old.ExtraUSD, old.ExtraCNY
		agentUSD, agentCNY = old.AgentAmountUSD, old.AgentAmountCNY
		agentCur, _, _, _ = moneyAmounts(agentUSD, agentCNY)
	} else {
		if _, extraUSD, extraCNY, err = moneyAmounts(request.ExtraCostsUSD, request.ExtraCostsCNY); err != nil {
			return models.Tracking{}, err
		}
		if agentCur, agentUSD, agentCNY, err = moneyAmounts(request.AgentAmountUSD, request.AgentAmountCNY); err != nil {
			return models.Tracking{}, err
		}
	}

	// Yangi yuk qatorlari.
	newLines := make([]models.TrackingCargoLineInput, 0, len(request.CargoItems))
	seen := make(map[int64]struct{}, len(request.CargoItems))
	for _, line := range request.CargoItems {
		if line.CargoItemID <= 0 {
			continue
		}
		if line.ShippedQuantity < 0 {
			return models.Tracking{}, ErrInvalidCargoSelection
		}
		if _, ok := seen[line.CargoItemID]; ok {
			return models.Tracking{}, ErrInvalidCargoSelection
		}
		seen[line.CargoItemID] = struct{}{}
		if line.ShippedQuantity == 0 {
			continue
		}
		newLines = append(newLines, line)
	}
	if len(newLines) == 0 {
		return models.Tracking{}, ErrNoShippedCargo
	}
	sort.Slice(newLines, func(i, j int) bool { return newLines[i].CargoItemID < newLines[j].CargoItemID })

	// Eski qatorlar (summa/yuk o'zgarganini aniqlash va bekor qilish uchun).
	type oldLine struct {
		Qty float64
	}
	oldLines := make(map[int64]oldLine)
	rows, err := tx.QueryContext(
		ctx,
		`SELECT cargo_item_id, shipped_quantity FROM tracking_cargo_items WHERE tracking_id = $1`,
		trackingID,
	)
	if err != nil {
		return models.Tracking{}, err
	}
	for rows.Next() {
		var id int64
		var qty float64
		if err := rows.Scan(&id, &qty); err != nil {
			rows.Close()
			return models.Tracking{}, err
		}
		oldLines[id] = oldLine{Qty: qty}
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return models.Tracking{}, err
	}
	rows.Close()

	cargoChanged := len(oldLines) != len(newLines)
	if !cargoChanged {
		for _, line := range newLines {
			prev, ok := oldLines[line.CargoItemID]
			if !ok || !amountsMatch(prev.Qty, line.ShippedQuantity) {
				cargoChanged = true
				break
			}
		}
	}
	moneyChanged := request.AgentID != old.AgentID ||
		!amountsMatch(extraUSD, old.ExtraUSD) || !amountsMatch(extraCNY, old.ExtraCNY) ||
		!amountsMatch(agentUSD, old.AgentAmountUSD) || !amountsMatch(agentCNY, old.AgentAmountCNY)

	if cargoChanged || moneyChanged {
		settled, err := r.sourceHasActiveSettlementTx(ctx, tx, trackingID, 0)
		if err != nil {
			return models.Tracking{}, err
		}
		if settled {
			return models.Tracking{}, ErrTrackingMoneyLocked
		}
	}

	// Eski va yangi yuk qatorlarini bir xil tartibda lock qilamiz (deadlock bo'lmasligi uchun).
	lockIDs := make([]int64, 0, len(oldLines)+len(newLines))
	lockSet := make(map[int64]struct{})
	for id := range oldLines {
		lockSet[id] = struct{}{}
	}
	for _, line := range newLines {
		lockSet[line.CargoItemID] = struct{}{}
	}
	for id := range lockSet {
		lockIDs = append(lockIDs, id)
	}
	sort.Slice(lockIDs, func(i, j int) bool { return lockIDs[i] < lockIDs[j] })

	affectedZayavkas := make(map[int64]struct{})
	type cargoMeta struct {
		ZayavkaID       int64
		PlannedQuantity float64
		WeightKg        float64
		VolumeM3        float64
	}
	metaByCargo := make(map[int64]cargoMeta, len(lockIDs))
	for _, id := range lockIDs {
		var meta cargoMeta
		if err := tx.QueryRowContext(
			ctx,
			`SELECT zayavka_id, quantity, weight, volume_m3
			 FROM zayavka_cargo_items
			 WHERE id = $1
			 FOR UPDATE`,
			id,
		).Scan(&meta.ZayavkaID, &meta.PlannedQuantity, &meta.WeightKg, &meta.VolumeM3); err != nil {
			if err == sql.ErrNoRows {
				return models.Tracking{}, ErrCargoItemNotFound
			}
			return models.Tracking{}, err
		}
		metaByCargo[id] = meta
		affectedZayavkas[meta.ZayavkaID] = struct{}{}
	}

	// Eski tannarx ulushlarini zayavka yuklaridan ayirib, qatorlarni o'chiramiz.
	if _, err := tx.ExecContext(
		ctx,
		`UPDATE zayavka_cargo_items c
		 SET total_cost_usd = c.total_cost_usd - u.sum_usd,
		     total_cost_cny = c.total_cost_cny - u.sum_cny,
		     avg_unit_cost_usd = CASE WHEN c.quantity > 0 THEN (c.total_cost_usd - u.sum_usd) / c.quantity ELSE 0 END,
		     avg_unit_cost_cny = CASE WHEN c.quantity > 0 THEN (c.total_cost_cny - u.sum_cny) / c.quantity ELSE 0 END
		 FROM (
		     SELECT cargo_item_id, SUM(amount_usd) AS sum_usd, SUM(amount_cny) AS sum_cny
		     FROM cargo_unit_costs
		     WHERE tracking_id = $1
		     GROUP BY cargo_item_id
		 ) u
		 WHERE c.id = u.cargo_item_id`,
		trackingID,
	); err != nil {
		return models.Tracking{}, err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM cargo_unit_costs WHERE tracking_id = $1`, trackingID); err != nil {
		return models.Tracking{}, err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM tracking_cargo_items WHERE tracking_id = $1`, trackingID); err != nil {
		return models.Tracking{}, err
	}

	// Yangi qatorlarni tekshirish (bu tracking'ning eski miqdori endi hisobga kirmaydi).
	const eps = 1e-9
	cumulative := make(map[int64]float64, len(newLines))
	weights := make([]float64, len(newLines))
	volumes := make([]float64, len(newLines))
	var totalWeightKg float64
	var primaryZayavkaID int64
	for i, line := range newLines {
		meta := metaByCargo[line.CargoItemID]
		var alreadyShipped float64
		if err := tx.QueryRowContext(
			ctx,
			`SELECT COALESCE(SUM(shipped_quantity), 0) FROM tracking_cargo_items WHERE cargo_item_id = $1`,
			line.CargoItemID,
		).Scan(&alreadyShipped); err != nil {
			return models.Tracking{}, err
		}
		if alreadyShipped+line.ShippedQuantity > meta.PlannedQuantity+eps {
			return models.Tracking{}, ErrInvalidCargoSelection
		}
		ratio := 1.0
		if meta.PlannedQuantity > 0 {
			ratio = line.ShippedQuantity / meta.PlannedQuantity
		}
		weights[i] = meta.WeightKg * ratio
		volumes[i] = meta.VolumeM3 * ratio
		totalWeightKg += weights[i]
		cumulative[line.CargoItemID] = alreadyShipped + line.ShippedQuantity
		if i == 0 {
			primaryZayavkaID = meta.ZayavkaID
		} else if primaryZayavkaID != meta.ZayavkaID {
			primaryZayavkaID = 0
		}
	}
	if totalWeightKg > settings.MaxWeightKg+1e-6 {
		return models.Tracking{}, ErrWeightCapacityExceeded
	}
	if request.ZayavkaID > 0 {
		if primaryZayavkaID != request.ZayavkaID {
			return models.Tracking{}, ErrInvalidCargoSelection
		}
	}

	// Summalar server tomonda CW bo'yicha taqsimlanadi (yaratishdagi bilan bir xil algoritm).
	lineUSD := allocateAmountsByCW(weights, volumes, settings.MaxWeightKg, settings.MaxVolumeM3,
		roundMoney(amountUSD+agentUSD+extraUSD))
	lineCNY := allocateAmountsByCW(weights, volumes, settings.MaxWeightKg, settings.MaxVolumeM3,
		roundMoney(amountCNY+agentCNY+extraCNY))

	var zayavkaID sql.NullInt64
	if primaryZayavkaID > 0 {
		zayavkaID = sql.NullInt64{Int64: primaryZayavkaID, Valid: true}
	}
	carNumber := strings.TrimSpace(request.CarNumber)
	if _, err := tx.ExecContext(
		ctx,
		`UPDATE trackings
		 SET zayavka_id = $1, warehouse_id = $2, agent_id = $3,
		     loading_date = $4, expected_arrival_date = $5,
		     car_number = $6, truck_id = NULLIF($7, 0), driver_name = $8, driver_phone = $9, gps_device = $10,
		     extra_costs_usd = $11, extra_costs_cny = $12,
		     agent_amount_usd = $13, agent_amount_cny = $14, agent_currency = $15
		 WHERE id = $16`,
		zayavkaID,
		request.WarehouseID,
		request.AgentID,
		loadingDate,
		expectedArrivalDate,
		carNumber,
		request.TruckID,
		strings.TrimSpace(request.DriverName),
		strings.TrimSpace(request.DriverPhone),
		strings.TrimSpace(request.GPSDevice),
		extraUSD,
		extraCNY,
		agentUSD,
		agentCNY,
		agentCur,
		trackingID,
	); err != nil {
		return models.Tracking{}, err
	}

	for i, line := range newLines {
		meta := metaByCargo[line.CargoItemID]
		lineCurrency := CurrencyUSD
		if lineCNY[i] > 0.004 {
			lineCurrency = CurrencyCNY
		}
		if _, err := tx.ExecContext(
			ctx,
			`INSERT INTO tracking_cargo_items (
				tracking_id, cargo_item_id, shipped_quantity, load_status,
				amount_usd, usd_cny_rate, amount_cny, currency
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
			trackingID,
			line.CargoItemID,
			line.ShippedQuantity,
			computeLoadStatus(cumulative[line.CargoItemID], meta.PlannedQuantity),
			lineUSD[i],
			0.0,
			lineCNY[i],
			lineCurrency,
		); err != nil {
			return models.Tracking{}, err
		}
		if err := r.addCargoCostDetailAndAggregateTx(
			ctx, tx, line.CargoItemID, request.AgentID, trackingID, 0,
			line.ShippedQuantity, lineUSD[i], 0, lineCNY[i], weights[i], volumes[i],
		); err != nil {
			return models.Tracking{}, err
		}
	}

	for id := range affectedZayavkas {
		if err := r.recalculateZayavkaWorkflowStatusTx(ctx, tx, id); err != nil {
			return models.Tracking{}, err
		}
	}

	// Qo'shimcha xarajat yozuvlari: jami o'zgargan bo'lsa bitta yozuvga almashtiriladi.
	if !amountsMatch(extraUSD, old.ExtraUSD) || !amountsMatch(extraCNY, old.ExtraCNY) {
		if _, err := tx.ExecContext(ctx, `DELETE FROM tracking_extra_cost_entries WHERE tracking_id = $1`, trackingID); err != nil {
			return models.Tracking{}, err
		}
		if extraUSD > 0.004 || extraCNY > 0.004 {
			if _, err := tx.ExecContext(
				ctx,
				`INSERT INTO tracking_extra_cost_entries (
					tracking_id, amount_usd, amount_cny, usd_cny_rate, comment, created_by
				) VALUES ($1, $2, $3, 0, $4, NULLIF($5, 0))`,
				trackingID, extraUSD, extraCNY, "Tahrirlashda o'zgartirilgan qo'shimcha xarajat", updatedBy,
			); err != nil {
				return models.Tracking{}, err
			}
		}
	}

	// Ombor ledger: tracking yozuvi bo'lsa, ombor/zayavka/izohni yangilaymiz.
	if _, err := tx.ExecContext(
		ctx,
		`UPDATE warehouse_ledger_entries
		 SET warehouse_id = $1, zayavka_id = NULLIF($2, 0), comment = $3
		 WHERE tracking_id = $4 AND entry_type = $5 AND voided_at IS NULL`,
		request.WarehouseID, primaryZayavkaID, carNumber, trackingID, models.WarehouseLedgerEntryTypeTrackingCharge,
	); err != nil {
		return models.Tracking{}, err
	}

	// Agent ledger: agent xarajati + qo'shimcha.
	agentTotalUSD := roundMoney(agentUSD + extraUSD)
	agentTotalCNY := roundMoney(agentCNY + extraCNY)
	agCur := CurrencyUSD
	if agentTotalCNY > 0.004 && agentTotalUSD <= 0.004 {
		agCur = CurrencyCNY
	}
	res, err := tx.ExecContext(
		ctx,
		`UPDATE agent_ledger_entries
		 SET agent_id = $1, currency = $2, amount_usd = $3, amount_cny = $4, usd_cny_rate = 0,
		     zayavka_id = NULLIF($5, 0), comment = $6
		 WHERE tracking_id = $7 AND entry_type = $8 AND voided_at IS NULL`,
		request.AgentID, agCur, agentTotalUSD, agentTotalCNY, primaryZayavkaID, carNumber,
		trackingID, models.AgentLedgerEntryTypeTrackingCharge,
	)
	if err != nil {
		return models.Tracking{}, err
	}
	if n, _ := res.RowsAffected(); n == 0 && (agentTotalUSD > 0.004 || agentTotalCNY > 0.004) {
		if err := r.createAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
			AgentID:    request.AgentID,
			EntryType:  models.AgentLedgerEntryTypeTrackingCharge,
			Direction:  models.AgentLedgerDirectionPlus,
			Currency:   agCur,
			AmountUSD:  agentTotalUSD,
			AmountCNY:  agentTotalCNY,
			TrackingID: trackingID,
			ZayavkaID:  primaryZayavkaID,
			Comment:    carNumber,
			CreatedBy:  updatedBy,
		}); err != nil {
			return models.Tracking{}, err
		}
	}

	if err := syncGpsAssignmentTx(ctx, tx, models.TruckTripKindTracking, trackingID,
		old.GPSDevice, request.GPSDevice); err != nil {
		return models.Tracking{}, err
	}

	if err := tx.Commit(); err != nil {
		return models.Tracking{}, err
	}
	return r.GetTrackingByID(ctx, trackingID)
}
