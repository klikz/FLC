package store

import (
	"context"

	"database/sql"

	"errors"

	"strings"

	"logistics-backend/internal/models"
)

var (
	ErrInvalidCashMovement     = errors.New("invalid cash movement")
	ErrCashMovementVoided      = errors.New("cash movement already voided")
	ErrCashMovementNotFound    = errors.New("cash movement not found")
	ErrCashMovementVoidExpired = errors.New("cash movement void window expired")
	ErrExtraCostLocked         = errors.New("extra costs locked")
)

type CashMovementFilter struct {
	Direction string

	Kind string

	Kinds []string

	ReceiverID int64

	AgentID int64

	WarehouseID int64

	From string

	To string

	IncludeVoided bool
}

// sharedPaidKinds count toward tracking/transfer remaining for both parties.
func sharedPaidKinds() []string {
	return []string{
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindReceiverCrossSettle,
		models.CashKindAgentPaymentOut,
		models.CashKindAgentAdvanceApply, // legacy rows
		models.CashKindWarehousePaymentOut,
	}
}

// receiverPaidKinds reduce mijoz remaining/unpaid on a tracking/transfer.
func receiverPaidKinds() []string {
	return []string{
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindReceiverCrossSettle,
	}
}

func cashKindAffectsCashIn(kind string) bool {

	return kind == models.CashKindReceiverIn ||

		kind == models.CashKindReceiverAdvanceIn ||

		kind == models.CashKindReceiverTrackingIn

}

func cashKindAffectsCashOut(kind string) bool {

	return kind == models.CashKindAgentPaymentOut ||

		kind == models.CashKindWarehousePaymentOut ||

		kind == models.CashKindAgentAdvanceGrant // legacy

}

func directionForKind(kind string) string {

	switch kind {

	case models.CashKindReceiverIn,

		models.CashKindReceiverAdvanceIn,

		models.CashKindReceiverTrackingIn:

		return models.CashMovementDirectionIn

	case models.CashKindAgentPaymentOut,

		models.CashKindWarehousePaymentOut,

		models.CashKindAgentAdvanceGrant,

		models.CashKindAgentAdvanceApply,

		models.CashKindReceiverAdvanceApply:

		return models.CashMovementDirectionOut

	default:

		return models.CashMovementDirectionOut

	}

}

func resolveCashKind(request models.CreateCashMovementRequest) (string, error) {

	kind := strings.TrimSpace(request.Kind)

	if kind == "" {

		switch strings.TrimSpace(request.Direction) {

		case models.CashMovementDirectionIn:

			if request.TrackingID > 0 || request.WarehouseTransferID > 0 {

				kind = models.CashKindReceiverTrackingIn

			} else {

				kind = models.CashKindReceiverAdvanceIn

			}

		case models.CashMovementDirectionOut:

			kind = models.CashKindAgentPaymentOut

		default:

			return "", ErrInvalidCashMovement

		}

	}

	switch kind {

	case models.CashKindReceiverAdvanceIn,

		models.CashKindReceiverTrackingIn,

		models.CashKindReceiverAdvanceApply,

		models.CashKindAgentPaymentOut,

		models.CashKindWarehousePaymentOut:

		return kind, nil

	case models.CashKindReceiverCrossSettle:

		return "", ErrInvalidCashMovement

	default:

		return "", ErrInvalidCashMovement

	}

}

func summarizeCashMovements(items []models.CashMovement) models.CashMovementSummary {

	summary := models.CashMovementSummary{

		AgentAdvances: make([]models.PartyAdvanceBalance, 0),

		ReceiverAdvances: make([]models.PartyAdvanceBalance, 0),
	}

	for _, item := range items {

		if item.IsVoided {

			continue

		}

		if cashKindAffectsCashIn(item.Kind) {

			summary.TotalInUSD += item.AmountUSD

			summary.TotalInCNY += item.AmountCNY

		}

		if cashKindAffectsCashOut(item.Kind) {

			summary.TotalOutUSD += item.AmountUSD

			summary.TotalOutCNY += item.AmountCNY

		}

	}

	summary.BalanceUSD = roundMoney(summary.TotalInUSD - summary.TotalOutUSD)

	summary.BalanceCNY = roundMoney(summary.TotalInCNY - summary.TotalOutCNY)

	return summary

}

type cashInsertParams struct {
	Kind                   string
	Direction              string
	Currency               string
	AmountUSD              float64
	UsdCnyRate             float64
	AmountCNY              float64
	ReceiverID             int64
	AgentID                int64
	WarehouseID            int64
	ZayavkaID              int64
	TrackingID             int64
	WarehouseTransferID    int64
	AgentLedgerEntryID     int64
	WarehouseLedgerEntryID int64
	ParentMovementID       int64
	Comment                string
	CreatedBy              int64
}

func (r *Repo) insertCashMovementTx(ctx context.Context, tx *sql.Tx, p cashInsertParams) (int64, error) {
	currency := normalizeCurrency(p.Currency)
	if currency == "" {
		currency = CurrencyUSD
	}
	var id int64
	err := tx.QueryRowContext(
		ctx,
		`INSERT INTO cash_movements (
			kind, direction, currency, amount_usd, usd_cny_rate, amount_cny,
			receiver_id, agent_id, warehouse_id, zayavka_id, tracking_id, warehouse_transfer_id,
			agent_ledger_entry_id, warehouse_ledger_entry_id, parent_movement_id, comment, created_by
		) VALUES (
			$1, $2, $3, $4, $5, $6,
			NULLIF($7, 0), NULLIF($8, 0), NULLIF($9, 0), NULLIF($10, 0), NULLIF($11, 0), NULLIF($12, 0),
			NULLIF($13, 0), NULLIF($14, 0), NULLIF($15, 0), NULLIF($16, ''), NULLIF($17, 0)
		) RETURNING id`,
		p.Kind, p.Direction, currency, p.AmountUSD, p.UsdCnyRate, p.AmountCNY,
		p.ReceiverID, p.AgentID, p.WarehouseID, p.ZayavkaID, p.TrackingID, p.WarehouseTransferID,
		p.AgentLedgerEntryID, p.WarehouseLedgerEntryID, p.ParentMovementID, strings.TrimSpace(p.Comment), p.CreatedBy,
	).Scan(&id)
	return id, err
}

func ensureAgentExistsTx(ctx context.Context, tx *sql.Tx, agentID int64) error {

	var exists bool

	if err := tx.QueryRowContext(ctx,

		`SELECT EXISTS(SELECT 1 FROM agents WHERE id = $1 AND deleted_at IS NULL)`, agentID,
	).Scan(&exists); err != nil {

		return err

	}

	if !exists {

		return ErrInvalidCashMovement

	}

	return nil

}

func ensureReceiverExistsTx(ctx context.Context, tx *sql.Tx, receiverID int64) error {

	var exists bool

	if err := tx.QueryRowContext(ctx,

		`SELECT EXISTS(SELECT 1 FROM receivers WHERE id = $1 AND deleted_at IS NULL)`, receiverID,
	).Scan(&exists); err != nil {

		return err

	}

	if !exists {

		return ErrInvalidCashMovement

	}

	return nil

}

func ensureZayavkaExistsTx(ctx context.Context, tx *sql.Tx, zayavkaID int64) error {

	var exists bool

	if err := tx.QueryRowContext(ctx,

		`SELECT EXISTS(SELECT 1 FROM zayavkas WHERE id = $1)`, zayavkaID,
	).Scan(&exists); err != nil {

		return err

	}

	if !exists {

		return ErrInvalidCashMovement

	}

	return nil

}

func (r *Repo) receiverAdvanceBalanceTx(ctx context.Context, tx *sql.Tx, receiverID int64) (usd, cny float64, err error) {

	err = tx.QueryRowContext(ctx,

		`SELECT COALESCE(SUM(CASE WHEN kind = $2 THEN amount_usd WHEN kind IN ($3, $4, $5) THEN -amount_usd ELSE 0 END), 0),

		        COALESCE(SUM(CASE WHEN kind = $2 THEN amount_cny WHEN kind IN ($3, $4, $5) THEN -amount_cny ELSE 0 END), 0)

		 FROM cash_movements

		 WHERE receiver_id = $1 AND voided_at IS NULL AND kind IN ($2, $3, $4, $5)`,

		receiverID,
		models.CashKindReceiverAdvanceIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverCrossSettle,
	).Scan(&usd, &cny)

	return leftoverAdvance(usd, 0), leftoverAdvance(cny, 0), err

}

func (r *Repo) CreateCashMovement(

	ctx context.Context,

	request models.CreateCashMovementRequest,

	createdBy int64,

) (models.CreateCashMovementResult, error) {

	kind, err := resolveCashKind(request)

	if err != nil {

		return models.CreateCashMovementResult{}, err

	}

	if request.AmountUSD <= 0 && request.AmountCNY <= 0 {

		return models.CreateCashMovementResult{}, ErrInvalidCashMovement

	}

	settings, err := r.GetChinaTruckSettings(ctx)

	if err != nil {

		return models.CreateCashMovementResult{}, err

	}

	currency, amountUSD, amountCNY, err := moneyInput(
		request.Currency, request.AmountUSD, request.AmountCNY,
	)
	usdCnyRate := 0.0
	_ = settings

	if err != nil {

		return models.CreateCashMovementResult{}, err

	}

	request.Currency = currency

	tx, err := r.store.db.BeginTx(ctx, nil)

	if err != nil {

		return models.CreateCashMovementResult{}, err

	}

	defer tx.Rollback()

	var createdIDs []int64

	switch kind {

	case models.CashKindReceiverAdvanceIn:

		id, err := r.createReceiverAdvanceInTx(ctx, tx, request, amountUSD, usdCnyRate, amountCNY, createdBy)

		if err != nil {

			return models.CreateCashMovementResult{}, err

		}

		createdIDs = append(createdIDs, id)

		applyIDs, err := r.applyReceiverAdvanceToUnpaidTx(

			ctx, tx, request.ReceiverID, id, usdCnyRate, request.Comment, createdBy,
		)

		if err != nil {

			return models.CreateCashMovementResult{}, err

		}

		createdIDs = append(createdIDs, applyIDs...)

	case models.CashKindReceiverTrackingIn, models.CashKindReceiverAdvanceApply:

		ids, err := r.settleReceiverTrackingPaymentTx(ctx, tx, request, amountUSD, usdCnyRate, amountCNY, createdBy)

		if err != nil {

			return models.CreateCashMovementResult{}, err

		}

		createdIDs = append(createdIDs, ids...)

	case models.CashKindAgentPaymentOut:

		ids, err := r.settleAgentPayableTx(ctx, tx, request, amountUSD, usdCnyRate, amountCNY, createdBy)

		if err != nil {

			return models.CreateCashMovementResult{}, err

		}

		createdIDs = append(createdIDs, ids...)

	case models.CashKindWarehousePaymentOut:

		ids, err := r.settleWarehousePayableTx(ctx, tx, request, amountUSD, usdCnyRate, amountCNY, createdBy)

		if err != nil {

			return models.CreateCashMovementResult{}, err

		}

		createdIDs = append(createdIDs, ids...)

	}

	if err := tx.Commit(); err != nil {

		return models.CreateCashMovementResult{}, err

	}

	movements := make([]models.CashMovement, 0, len(createdIDs))

	for _, id := range createdIDs {

		item, err := r.getCashMovement(ctx, id)

		if err != nil {

			return models.CreateCashMovementResult{}, err

		}

		movements = append(movements, item)

	}

	return models.CreateCashMovementResult{Movements: movements}, nil

}

func (r *Repo) createReceiverAdvanceInTx(

	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,

	amountUSD, usdCnyRate, amountCNY float64, createdBy int64,

) (int64, error) {

	if request.ReceiverID <= 0 || request.AgentID != 0 || request.TrackingID != 0 || request.WarehouseTransferID != 0 {

		return 0, ErrInvalidCashMovement

	}

	if err := ensureReceiverExistsTx(ctx, tx, request.ReceiverID); err != nil {

		return 0, err

	}

	if request.ZayavkaID > 0 {

		if err := ensureZayavkaExistsTx(ctx, tx, request.ZayavkaID); err != nil {

			return 0, err

		}

	}

	return r.insertCashMovementTx(ctx, tx, cashInsertParams{

		Kind: models.CashKindReceiverAdvanceIn, Direction: models.CashMovementDirectionIn,

		Currency: request.Currency,

		AmountUSD: amountUSD, UsdCnyRate: usdCnyRate, AmountCNY: amountCNY,

		ReceiverID: request.ReceiverID, ZayavkaID: request.ZayavkaID,

		Comment: request.Comment, CreatedBy: createdBy,
	})

}

func (r *Repo) loadTrackingSettleContextTx(

	ctx context.Context, tx *sql.Tx, trackingID, receiverID int64,

) (agentID, zayavkaID int64, err error) {

	err = tx.QueryRowContext(ctx,

		`SELECT COALESCE(t.agent_id, 0), COALESCE(t.zayavka_id, 0)

		 FROM trackings t

		 WHERE t.id = $1`, trackingID,
	).Scan(&agentID, &zayavkaID)

	if errors.Is(err, sql.ErrNoRows) {

		return 0, 0, ErrInvalidCashMovement

	}

	if err != nil {

		return 0, 0, err

	}

	if receiverID > 0 {

		var onCargo bool

		if err := tx.QueryRowContext(ctx,

			`SELECT EXISTS(

				SELECT 1

				FROM tracking_cargo_items tci

				JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id

				JOIN zayavkas rz ON rz.id = c.zayavka_id

				WHERE tci.tracking_id = $1 AND rz.receiver_id = $2

			)`, trackingID, receiverID,
		).Scan(&onCargo); err != nil {

			return 0, 0, err

		}

		if !onCargo {

			return 0, 0, ErrInvalidCashMovement

		}

	}

	return agentID, zayavkaID, nil

}

func (r *Repo) clientPaymentWarehouseLedgerTx(
	ctx context.Context, tx *sql.Tx,
	trackingID, transferID, zayavkaID int64,
	amountUSD, amountCNY, usdCnyRate float64,
	comment string, createdBy int64,
) (int64, error) {
	_, warehouseID, err := r.loadSourcePartyIDsTx(ctx, tx, trackingID, transferID)
	if err != nil {
		return 0, err
	}
	inCNY := amountCNY > 0.004 && amountUSD <= 0.004
	settleAmt := amountUSD
	if inCNY {
		settleAmt = amountCNY
	}
	return r.insertCappedWarehousePaymentTx(
		ctx, tx, warehouseID, trackingID, transferID, zayavkaID,
		inCNY, settleAmt, usdCnyRate, comment, createdBy,
	)
}

func (r *Repo) createReceiverTrackingInTx(

	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,

	amountUSD, usdCnyRate, amountCNY float64, createdBy, parentID int64, ledgerUSD float64,

) (int64, error) {

	if request.ReceiverID <= 0 || request.AgentID != 0 || !hasExclusiveCashSource(request.TrackingID, request.WarehouseTransferID) {

		return 0, ErrInvalidCashMovement

	}

	if err := ensureReceiverExistsTx(ctx, tx, request.ReceiverID); err != nil {

		return 0, err

	}

	agentID, zayavkaID, err := r.loadReceiverSettleContextTx(ctx, tx, request.TrackingID, request.WarehouseTransferID, request.ReceiverID)

	if err != nil {

		return 0, err

	}

	if request.ZayavkaID > 0 {

		zayavkaID = request.ZayavkaID

		if err := ensureZayavkaExistsTx(ctx, tx, zayavkaID); err != nil {

			return 0, err

		}

	}

	var ledgerID int64

	if settleSideAllowsAgent(request.SettleSide) && agentID > 0 && ledgerUSD > 0.004 {
		ledUSD, ledCNY := exclusiveCurrencyAmounts(amountCNY > 0.004 && amountUSD <= 0.004, ledgerUSD)

		ledgerID, err = r.insertAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{

			AgentID: agentID, EntryType: models.AgentLedgerEntryTypeAgentPayment,

			Direction: models.AgentLedgerDirectionMinus, AmountUSD: ledUSD,

			UsdCnyRate: usdCnyRate, AmountCNY: ledCNY,

			TrackingID: request.TrackingID, WarehouseTransferID: request.WarehouseTransferID, ZayavkaID: zayavkaID,

			Comment: strings.TrimSpace(request.Comment), CreatedBy: createdBy,
		})

		if err != nil {

			return 0, err

		}

	}

	var whLedgerID int64
	if settleSideAllowsWarehouse(request.SettleSide) {
		whLedgerID, err = r.clientPaymentWarehouseLedgerTx(
			ctx, tx, request.TrackingID, request.WarehouseTransferID, zayavkaID,
			amountUSD, amountCNY, usdCnyRate, request.Comment, createdBy,
		)
		if err != nil {
			return 0, err
		}
	}

	return r.insertCashMovementTx(ctx, tx, cashInsertParams{

		Kind: models.CashKindReceiverTrackingIn, Direction: models.CashMovementDirectionIn,

		Currency: request.Currency,

		AmountUSD: amountUSD, UsdCnyRate: usdCnyRate, AmountCNY: amountCNY,

		ReceiverID: request.ReceiverID, ZayavkaID: zayavkaID,

		TrackingID: request.TrackingID, WarehouseTransferID: request.WarehouseTransferID,
		AgentLedgerEntryID: ledgerID, WarehouseLedgerEntryID: whLedgerID,

		ParentMovementID: parentID,

		Comment: request.Comment, CreatedBy: createdBy,
	})

}

func (r *Repo) createReceiverAdvanceApplyTx(

	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,

	amountUSD, usdCnyRate, amountCNY float64, createdBy, parentID int64, ledgerUSD float64,

) (int64, error) {

	if request.ReceiverID <= 0 || request.AgentID != 0 || !hasExclusiveCashSource(request.TrackingID, request.WarehouseTransferID) {

		return 0, ErrInvalidCashMovement

	}

	if err := ensureReceiverExistsTx(ctx, tx, request.ReceiverID); err != nil {

		return 0, err

	}

	availUSD, availCNY, err := r.receiverAdvanceBalanceTx(ctx, tx, request.ReceiverID)

	if err != nil {

		return 0, err

	}

	if amountUSD > availUSD+0.004 {

		return 0, ErrInvalidCashMovement

	}

	if amountCNY > availCNY+0.004 {

		amountCNY = availCNY

	}

	agentID, zayavkaID, err := r.loadReceiverSettleContextTx(ctx, tx, request.TrackingID, request.WarehouseTransferID, request.ReceiverID)

	if err != nil {

		return 0, err

	}

	if request.ZayavkaID > 0 {

		zayavkaID = request.ZayavkaID

	}

	var ledgerID int64

	if settleSideAllowsAgent(request.SettleSide) && agentID > 0 && ledgerUSD > 0.004 {
		ledUSD, ledCNY := exclusiveCurrencyAmounts(amountCNY > 0.004 && amountUSD <= 0.004, ledgerUSD)

		ledgerID, err = r.insertAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{

			AgentID: agentID, EntryType: models.AgentLedgerEntryTypeAgentPayment,

			Direction: models.AgentLedgerDirectionMinus, AmountUSD: ledUSD,

			UsdCnyRate: usdCnyRate, AmountCNY: ledCNY,

			TrackingID: request.TrackingID, WarehouseTransferID: request.WarehouseTransferID, ZayavkaID: zayavkaID,

			Comment: strings.TrimSpace(request.Comment), CreatedBy: createdBy,
		})

		if err != nil {

			return 0, err

		}

	}

	var whLedgerID int64
	if settleSideAllowsWarehouse(request.SettleSide) {
		whLedgerID, err = r.clientPaymentWarehouseLedgerTx(
			ctx, tx, request.TrackingID, request.WarehouseTransferID, zayavkaID,
			amountUSD, amountCNY, usdCnyRate, request.Comment, createdBy,
		)
		if err != nil {
			return 0, err
		}
	}

	return r.insertCashMovementTx(ctx, tx, cashInsertParams{

		Kind: models.CashKindReceiverAdvanceApply, Direction: models.CashMovementDirectionOut,

		Currency: request.Currency,

		AmountUSD: amountUSD, UsdCnyRate: usdCnyRate, AmountCNY: amountCNY,

		ReceiverID: request.ReceiverID, ZayavkaID: zayavkaID,

		TrackingID: request.TrackingID, WarehouseTransferID: request.WarehouseTransferID,
		AgentLedgerEntryID: ledgerID, WarehouseLedgerEntryID: whLedgerID,

		ParentMovementID: parentID,

		Comment: request.Comment, CreatedBy: createdBy,
	})

}

func (r *Repo) settleAgentPayableTx(

	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,

	amountUSD, usdCnyRate, amountCNY float64, createdBy int64,

) ([]int64, error) {

	if request.AgentID <= 0 || request.ReceiverID != 0 {

		return nil, ErrInvalidCashMovement

	}

	if request.TrackingID <= 0 && request.WarehouseTransferID <= 0 {

		return nil, ErrInvalidCashMovement

	}

	if err := ensureAgentExistsTx(ctx, tx, request.AgentID); err != nil {

		return nil, err

	}

	if request.TrackingID > 0 {

		var trackingAgentID int64

		err := tx.QueryRowContext(ctx,

			`SELECT COALESCE(agent_id, 0) FROM trackings WHERE id = $1`, request.TrackingID,
		).Scan(&trackingAgentID)

		if errors.Is(err, sql.ErrNoRows) {

			return nil, ErrInvalidCashMovement

		}

		if err != nil {

			return nil, err

		}

		if trackingAgentID > 0 && trackingAgentID != request.AgentID {

			return nil, ErrInvalidCashMovement

		}

	}

	if request.WarehouseTransferID > 0 {

		var transferAgentID int64

		err := tx.QueryRowContext(ctx,

			`SELECT COALESCE(agent_id, 0) FROM warehouse_transfers WHERE id = $1`, request.WarehouseTransferID,
		).Scan(&transferAgentID)

		if errors.Is(err, sql.ErrNoRows) {

			return nil, ErrInvalidCashMovement

		}

		if err != nil {

			return nil, err

		}

		if transferAgentID > 0 && transferAgentID != request.AgentID {

			return nil, ErrInvalidCashMovement

		}

	}

	zayavkaID := request.ZayavkaID

	if zayavkaID > 0 {

		if err := ensureZayavkaExistsTx(ctx, tx, zayavkaID); err != nil {

			return nil, err

		}

	} else if request.TrackingID > 0 {

		_ = tx.QueryRowContext(ctx,

			`SELECT COALESCE(zayavka_id, 0) FROM trackings WHERE id = $1`, request.TrackingID,
		).Scan(&zayavkaID)

	}

	createdIDs := make([]int64, 0, 4)

	// Avval mijoz(lar) oldindan to'lovini tracking/transferga yeclamiz, keyin asosiy chiqim.
	advIDs, err := r.applySourceReceiverAdvancesTx(
		ctx, tx, request.TrackingID, request.WarehouseTransferID, usdCnyRate, request.Comment, createdBy,
	)
	if err != nil {
		return nil, err
	}
	createdIDs = append(createdIDs, advIDs...)

	currency := normalizeCurrency(request.Currency)
	var remainingUSD, remainingCNY float64
	var remErr error
	if request.TrackingID > 0 {
		remainingUSD, remainingCNY, remErr = r.trackingAgentRemainingTx(ctx, tx, request.TrackingID)
	} else {
		remainingUSD, remainingCNY, remErr = r.transferAgentRemainingTx(ctx, tx, request.WarehouseTransferID)
	}
	if remErr != nil {
		return nil, remErr
	}

	if currency == CurrencyCNY {
		if remainingCNY < 0.004 {
			if len(createdIDs) == 0 {
				return nil, ErrInvalidCashMovement
			}
			if err := r.linkCashMovementSiblingsTx(ctx, tx, createdIDs, false); err != nil {
				return nil, err
			}
			return createdIDs, nil
		}
		if amountCNY > remainingCNY {
			amountCNY = remainingCNY
		}
		amountUSD = 0
	} else {
		currency = CurrencyUSD
		if remainingUSD < 0.004 {
			if len(createdIDs) == 0 {
				return nil, ErrInvalidCashMovement
			}
			if err := r.linkCashMovementSiblingsTx(ctx, tx, createdIDs, false); err != nil {
				return nil, err
			}
			return createdIDs, nil
		}
		if amountUSD > remainingUSD {
			amountUSD = remainingUSD
		}
		amountCNY = 0
	}

	ledgerID, err := r.insertAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
		AgentID: request.AgentID, EntryType: models.AgentLedgerEntryTypeAgentPayment,
		Direction: models.AgentLedgerDirectionMinus, Currency: currency,
		AmountUSD: amountUSD, UsdCnyRate: usdCnyRate, AmountCNY: amountCNY,
		TrackingID: request.TrackingID, WarehouseTransferID: request.WarehouseTransferID,
		ZayavkaID: zayavkaID, Comment: strings.TrimSpace(request.Comment), CreatedBy: createdBy,
	})
	if err != nil {
		return nil, err
	}

	id, err := r.insertCashMovementTx(ctx, tx, cashInsertParams{
		Kind: models.CashKindAgentPaymentOut, Direction: models.CashMovementDirectionOut,
		Currency:  currency,
		AmountUSD: amountUSD, UsdCnyRate: usdCnyRate, AmountCNY: amountCNY,
		AgentID: request.AgentID, ZayavkaID: zayavkaID,
		TrackingID: request.TrackingID, WarehouseTransferID: request.WarehouseTransferID,
		AgentLedgerEntryID: ledgerID, Comment: request.Comment, CreatedBy: createdBy,
	})
	if err != nil {
		return nil, err
	}

	createdIDs = append(createdIDs, id)

	if err := r.linkCashMovementSiblingsTx(ctx, tx, createdIDs, true); err != nil {
		return nil, err
	}

	inCNY := currency == CurrencyCNY
	settleAmt := amountUSD
	if inCNY {
		settleAmt = amountCNY
	}
	childIDs, crossErr := r.applyClientCrossSettleTx(
		ctx, tx, request.TrackingID, request.WarehouseTransferID, id,
		inCNY, settleAmt, usdCnyRate, request.Comment, createdBy,
	)
	if crossErr != nil {
		return nil, crossErr
	}
	createdIDs = append(createdIDs, childIDs...)

	return createdIDs, nil

}

func (r *Repo) settleWarehousePayableTx(
	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,
	amountUSD, usdCnyRate, amountCNY float64, createdBy int64,
) ([]int64, error) {
	if request.WarehouseID <= 0 || request.ReceiverID != 0 || request.AgentID != 0 {
		return nil, ErrInvalidCashMovement
	}
	if request.TrackingID <= 0 && request.WarehouseTransferID <= 0 {
		return nil, ErrInvalidCashMovement
	}
	if err := ensureWarehouseExistsTx(ctx, tx, request.WarehouseID); err != nil {
		return nil, err
	}

	createdIDs := make([]int64, 0, 4)
	advIDs, advErr := r.applySourceReceiverAdvancesTx(
		ctx, tx, request.TrackingID, request.WarehouseTransferID, usdCnyRate, request.Comment, createdBy,
	)
	if advErr != nil {
		return nil, advErr
	}
	createdIDs = append(createdIDs, advIDs...)

	currency := normalizeCurrency(request.Currency)
	var remainingUSD, remainingCNY float64
	var err error
	if request.TrackingID > 0 {
		var trackingWarehouseID int64
		err = tx.QueryRowContext(ctx,
			`SELECT COALESCE(warehouse_id, 0) FROM trackings WHERE id = $1`, request.TrackingID,
		).Scan(&trackingWarehouseID)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrInvalidCashMovement
		}
		if err != nil {
			return nil, err
		}
		if trackingWarehouseID > 0 && trackingWarehouseID != request.WarehouseID {
			return nil, ErrInvalidCashMovement
		}
		remainingUSD, remainingCNY, err = r.trackingWarehouseRemainingTx(ctx, tx, request.TrackingID)
	} else {
		var fromWarehouseID int64
		err = tx.QueryRowContext(ctx,
			`SELECT COALESCE(from_warehouse_id, 0) FROM warehouse_transfers WHERE id = $1`, request.WarehouseTransferID,
		).Scan(&fromWarehouseID)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrInvalidCashMovement
		}
		if err != nil {
			return nil, err
		}
		if fromWarehouseID > 0 && fromWarehouseID != request.WarehouseID {
			return nil, ErrInvalidCashMovement
		}
		remainingUSD, remainingCNY, err = r.transferWarehouseRemainingTx(ctx, tx, request.WarehouseTransferID)
	}
	if err != nil {
		return nil, err
	}

	if currency == CurrencyCNY {
		if remainingCNY < 0.004 {
			if len(createdIDs) == 0 {
				return nil, ErrInvalidCashMovement
			}
			if err := r.linkCashMovementSiblingsTx(ctx, tx, createdIDs, false); err != nil {
				return nil, err
			}
			return createdIDs, nil
		}
		if amountCNY > remainingCNY {
			amountCNY = remainingCNY
		}
		amountUSD = 0
	} else {
		if remainingUSD < 0.004 {
			if len(createdIDs) == 0 {
				return nil, ErrInvalidCashMovement
			}
			if err := r.linkCashMovementSiblingsTx(ctx, tx, createdIDs, false); err != nil {
				return nil, err
			}
			return createdIDs, nil
		}
		if amountUSD > remainingUSD {
			amountUSD = remainingUSD
		}
		amountCNY = 0
		currency = CurrencyUSD
	}

	zayavkaID := request.ZayavkaID
	if zayavkaID <= 0 && request.TrackingID > 0 {
		_ = tx.QueryRowContext(ctx,
			`SELECT COALESCE(zayavka_id, 0) FROM trackings WHERE id = $1`, request.TrackingID,
		).Scan(&zayavkaID)
	}

	ledgerID, err := r.insertWarehouseLedgerEntryTx(ctx, tx, models.WarehouseLedgerEntry{
		WarehouseID:         request.WarehouseID,
		EntryType:           models.WarehouseLedgerEntryTypePayment,
		Direction:           models.WarehouseLedgerDirectionMinus,
		Currency:            currency,
		AmountUSD:           amountUSD,
		UsdCnyRate:          usdCnyRate,
		AmountCNY:           amountCNY,
		TrackingID:          request.TrackingID,
		WarehouseTransferID: request.WarehouseTransferID,
		ZayavkaID:           zayavkaID,
		Comment:             strings.TrimSpace(request.Comment),
		CreatedBy:           createdBy,
	})
	if err != nil {
		return nil, err
	}

	id, err := r.insertCashMovementTx(ctx, tx, cashInsertParams{
		Kind:                   models.CashKindWarehousePaymentOut,
		Direction:              models.CashMovementDirectionOut,
		Currency:               currency,
		AmountUSD:              amountUSD,
		UsdCnyRate:             usdCnyRate,
		AmountCNY:              amountCNY,
		WarehouseID:            request.WarehouseID,
		ZayavkaID:              zayavkaID,
		TrackingID:             request.TrackingID,
		WarehouseTransferID:    request.WarehouseTransferID,
		WarehouseLedgerEntryID: ledgerID,
		Comment:                request.Comment,
		CreatedBy:              createdBy,
	})
	if err != nil {
		return nil, err
	}
	createdIDs = append(createdIDs, id)
	if err := r.linkCashMovementSiblingsTx(ctx, tx, createdIDs, true); err != nil {
		return nil, err
	}

	inCNY := currency == CurrencyCNY
	settleAmt := amountUSD
	if inCNY {
		settleAmt = amountCNY
	}
	childIDs, crossErr := r.applyClientCrossSettleTx(
		ctx, tx, request.TrackingID, request.WarehouseTransferID, id,
		inCNY, settleAmt, usdCnyRate, request.Comment, createdBy,
	)
	if crossErr != nil {
		return nil, crossErr
	}
	createdIDs = append(createdIDs, childIDs...)
	return createdIDs, nil
}
