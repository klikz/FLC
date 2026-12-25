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
		models.CashKindAgentAdvanceApply,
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

		kind == models.CashKindAgentAdvanceGrant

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

// resolveCashKind: API orqali yaratiladigan turlar. receiver_tracking_in (eski) endi oddiy
// mijoz kirimi (receiver_advance_in) sifatida yoziladi; apply/cross_settle faqat ichki.
func resolveCashKind(request models.CreateCashMovementRequest) (string, error) {
	kind := strings.TrimSpace(request.Kind)
	if kind == "" {
		switch strings.TrimSpace(request.Direction) {
		case models.CashMovementDirectionIn:
			kind = models.CashKindReceiverAdvanceIn
		case models.CashMovementDirectionOut:
			kind = models.CashKindAgentPaymentOut
		default:
			return "", ErrInvalidCashMovement
		}
	}
	switch kind {
	case models.CashKindReceiverAdvanceIn, models.CashKindReceiverTrackingIn:
		return models.CashKindReceiverAdvanceIn, nil
	case models.CashKindAgentPaymentOut, models.CashKindWarehousePaymentOut,
		models.CashKindAgentAdvanceGrant, models.CashKindAgentAdvanceApply:
		return kind, nil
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
	SettleSide             string
	IdempotencyKey         string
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
			agent_ledger_entry_id, warehouse_ledger_entry_id, parent_movement_id, comment, created_by,
			settle_side, idempotency_key
		) VALUES (
			$1, $2, $3, $4, $5, $6,
			NULLIF($7, 0), NULLIF($8, 0), NULLIF($9, 0), NULLIF($10, 0), NULLIF($11, 0), NULLIF($12, 0),
			NULLIF($13, 0), NULLIF($14, 0), NULLIF($15, 0), NULLIF($16, ''), NULLIF($17, 0),
			NULLIF($18, ''), NULLIF($19, '')
		) RETURNING id`,
		p.Kind, p.Direction, currency, p.AmountUSD, p.UsdCnyRate, p.AmountCNY,
		p.ReceiverID, p.AgentID, p.WarehouseID, p.ZayavkaID, p.TrackingID, p.WarehouseTransferID,
		p.AgentLedgerEntryID, p.WarehouseLedgerEntryID, p.ParentMovementID, strings.TrimSpace(p.Comment), p.CreatedBy,
		normalizeSettleSide(p.SettleSide), strings.TrimSpace(p.IdempotencyKey),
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

func (r *Repo) CreateCashMovement(
	ctx context.Context,
	request models.CreateCashMovementRequest,
	createdBy int64,
) (models.CreateCashMovementResult, error) {
	kind, err := resolveCashKind(request)
	if err != nil {
		return models.CreateCashMovementResult{}, err
	}
	key := strings.TrimSpace(request.IdempotencyKey)
	request.IdempotencyKey = key
	if existing, ok, err := r.cashResultByIdempotencyKey(ctx, key); err != nil || ok {
		return existing, err
	}
	_, amountUSD, amountCNY, err := moneyAmounts(request.AmountUSD, request.AmountCNY)
	if err != nil {
		return models.CreateCashMovementResult{}, err
	}
	if amountUSD <= 0.004 && amountCNY <= 0.004 {
		return models.CreateCashMovementResult{}, ErrInvalidMoneyInput
	}

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.CreateCashMovementResult{}, err
	}
	defer tx.Rollback()

	var createdIDs []int64
	switch kind {
	case models.CashKindReceiverAdvanceIn:
		createdIDs, err = r.createReceiverAdvanceInTx(ctx, tx, request, amountUSD, amountCNY, createdBy)
	case models.CashKindAgentPaymentOut:
		createdIDs, err = r.settleAgentPayableTx(ctx, tx, request, amountUSD, amountCNY, createdBy)
	case models.CashKindWarehousePaymentOut:
		createdIDs, err = r.settleWarehousePayableTx(ctx, tx, request, amountUSD, amountCNY, createdBy)
	case models.CashKindAgentAdvanceGrant:
		createdIDs, err = r.createAgentAdvanceGrantTx(ctx, tx, request, amountUSD, amountCNY, createdBy)
	case models.CashKindAgentAdvanceApply:
		createdIDs, err = r.payFromAgentAdvanceTx(ctx, tx, request, amountUSD, amountCNY, createdBy)
	default:
		err = ErrInvalidCashMovement
	}
	if err != nil {
		return r.idempotentRetryOrError(ctx, key, err)
	}
	if err := tx.Commit(); err != nil {
		return r.idempotentRetryOrError(ctx, key, err)
	}
	return r.loadCashMovements(ctx, createdIDs)
}

func (r *Repo) loadCashMovements(ctx context.Context, ids []int64) (models.CreateCashMovementResult, error) {
	movements := make([]models.CashMovement, 0, len(ids))
	for _, id := range ids {
		item, err := r.getCashMovement(ctx, id)
		if err != nil {
			return models.CreateCashMovementResult{}, err
		}
		movements = append(movements, item)
	}
	return models.CreateCashMovementResult{Movements: movements}, nil
}

// createReceiverAdvanceInTx: mijoz kassaga pul berdi — balans oshadi. Agent/ombor ledgeriga tegmaydi.
// Faqat oldindan pul: tracking/transfer/zayavkaga bog'lanmaydi. USD va CNY bo'lsa — ikki qator (root + bola).
func (r *Repo) createReceiverAdvanceInTx(
	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,
	amountUSD, amountCNY float64, createdBy int64,
) ([]int64, error) {
	if request.ReceiverID <= 0 || request.AgentID != 0 || request.WarehouseID != 0 ||
		request.TrackingID != 0 || request.WarehouseTransferID != 0 || request.ZayavkaID != 0 {
		return nil, ErrInvalidCashMovement
	}
	if err := ensureReceiverExistsTx(ctx, tx, request.ReceiverID); err != nil {
		return nil, err
	}
	ids := make([]int64, 0, 2)
	for _, lane := range moneyLanes(amountUSD, amountCNY) {
		usd, cny := exclusiveCurrencyAmounts(lane.inCNY, lane.amount)
		var rootID int64
		key := ""
		if len(ids) > 0 {
			rootID = ids[0]
		} else {
			key = request.IdempotencyKey
		}
		id, err := r.insertCashMovementTx(ctx, tx, cashInsertParams{
			Kind: models.CashKindReceiverAdvanceIn, Direction: models.CashMovementDirectionIn,
			Currency: lane.currency(), AmountUSD: usd, AmountCNY: cny,
			ReceiverID: request.ReceiverID,
			ParentMovementID: rootID, IdempotencyKey: key,
			Comment: request.Comment, CreatedBy: createdBy,
		})
		if err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, nil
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

// settleAgentPayableTx: umumiy agentga to'lov (kassa chiqimi). Mijozlarga FIFO (agent ulushi bo'yicha).
func (r *Repo) settleAgentPayableTx(
	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,
	amountUSD, amountCNY float64, createdBy int64,
) ([]int64, error) {
	if request.AgentID <= 0 || request.ReceiverID != 0 || request.WarehouseID != 0 ||
		!hasExclusiveCashSource(request.TrackingID, request.WarehouseTransferID) {
		return nil, ErrInvalidCashMovement
	}
	if err := ensureAgentExistsTx(ctx, tx, request.AgentID); err != nil {
		return nil, err
	}
	if err := lockCashSourceTx(ctx, tx, request.TrackingID, request.WarehouseTransferID); err != nil {
		return nil, err
	}
	sourceAgentID, _, err := r.loadSourcePartyIDsTx(ctx, tx, request.TrackingID, request.WarehouseTransferID)
	if err != nil {
		return nil, err
	}
	if sourceAgentID > 0 && sourceAgentID != request.AgentID {
		return nil, ErrInvalidCashMovement
	}
	zayavkaID, err := r.resolveSourceZayavkaTx(ctx, tx, request.ZayavkaID, request.TrackingID)
	if err != nil {
		return nil, err
	}
	remUSD, remCNY, err := r.sourceAgentRemainingTx(ctx, tx, request.TrackingID, request.WarehouseTransferID)
	if err != nil {
		return nil, err
	}
	if err := checkLanesWithinLimit(models.CashSettleSideAgent, amountUSD, amountCNY, remUSD, remCNY); err != nil {
		return nil, err
	}
	return r.payPartyLanesTx(ctx, tx, partyPayParams{
		Side: models.CashSettleSideAgent, PartyID: request.AgentID,
		TrackingID: request.TrackingID, TransferID: request.WarehouseTransferID, ZayavkaID: zayavkaID,
		AmountUSD: amountUSD, AmountCNY: amountCNY,
		IdempotencyKey: request.IdempotencyKey, Comment: request.Comment, CreatedBy: createdBy,
	})
}

// settleWarehousePayableTx: umumiy omborga to'lov (kassa chiqimi). Mijozlarga FIFO (ombor ulushi bo'yicha).
func (r *Repo) settleWarehousePayableTx(
	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,
	amountUSD, amountCNY float64, createdBy int64,
) ([]int64, error) {
	if request.WarehouseID <= 0 || request.ReceiverID != 0 || request.AgentID != 0 ||
		!hasExclusiveCashSource(request.TrackingID, request.WarehouseTransferID) {
		return nil, ErrInvalidCashMovement
	}
	if err := ensureWarehouseExistsTx(ctx, tx, request.WarehouseID); err != nil {
		return nil, err
	}
	if err := lockCashSourceTx(ctx, tx, request.TrackingID, request.WarehouseTransferID); err != nil {
		return nil, err
	}
	_, sourceWarehouseID, err := r.loadSourcePartyIDsTx(ctx, tx, request.TrackingID, request.WarehouseTransferID)
	if err != nil {
		return nil, err
	}
	if sourceWarehouseID > 0 && sourceWarehouseID != request.WarehouseID {
		return nil, ErrInvalidCashMovement
	}
	zayavkaID, err := r.resolveSourceZayavkaTx(ctx, tx, request.ZayavkaID, request.TrackingID)
	if err != nil {
		return nil, err
	}
	remUSD, remCNY, err := r.sourceWarehouseRemainingTx(ctx, tx, request.TrackingID, request.WarehouseTransferID)
	if err != nil {
		return nil, err
	}
	if err := checkLanesWithinLimit(models.CashSettleSideWarehouse, amountUSD, amountCNY, remUSD, remCNY); err != nil {
		return nil, err
	}
	return r.payPartyLanesTx(ctx, tx, partyPayParams{
		Side: models.CashSettleSideWarehouse, PartyID: request.WarehouseID,
		TrackingID: request.TrackingID, TransferID: request.WarehouseTransferID, ZayavkaID: zayavkaID,
		AmountUSD: amountUSD, AmountCNY: amountCNY,
		IdempotencyKey: request.IdempotencyKey, Comment: request.Comment, CreatedBy: createdBy,
	})
}

func (r *Repo) resolveSourceZayavkaTx(ctx context.Context, tx *sql.Tx, zayavkaID, trackingID int64) (int64, error) {
	if zayavkaID > 0 {
		return zayavkaID, ensureZayavkaExistsTx(ctx, tx, zayavkaID)
	}
	if trackingID > 0 {
		if err := tx.QueryRowContext(ctx,
			`SELECT COALESCE(zayavka_id, 0) FROM trackings WHERE id = $1`, trackingID,
		).Scan(&zayavkaID); err != nil && !errors.Is(err, sql.ErrNoRows) {
			return 0, err
		}
	}
	return zayavkaID, nil
}
