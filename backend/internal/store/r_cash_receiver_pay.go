package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5/pgconn"

	"logistics-backend/internal/models"
)

var ErrCashAmountExceedsRemaining = errors.New("amount exceeds remaining")

// CashAmountExceedsError: so'ralgan summa ruxsat etilgan qoldiqdan katta (jim kesilmaydi).
type CashAmountExceedsError struct {
	Side         string
	RemainingUSD float64
	RemainingCNY float64
}

func (e *CashAmountExceedsError) Error() string {
	return fmt.Sprintf("%s: amount exceeds remaining (usd %.2f, cny %.2f)", e.Side, e.RemainingUSD, e.RemainingCNY)
}

func (e *CashAmountExceedsError) Unwrap() error { return ErrCashAmountExceedsRemaining }

// moneyLane — bitta valyuta bo'yicha summa (USD yoki CNY, hech qachon ikkalasi).
type moneyLane struct {
	inCNY  bool
	amount float64
}

func (l moneyLane) currency() string {
	if l.inCNY {
		return CurrencyCNY
	}
	return CurrencyUSD
}

// moneyLanes: USD avval, keyin CNY; nol summalar tashlanadi.
func moneyLanes(usd, cny float64) []moneyLane {
	lanes := make([]moneyLane, 0, 2)
	if v := roundMoney(usd); v > 0.004 {
		lanes = append(lanes, moneyLane{inCNY: false, amount: v})
	}
	if v := roundMoney(cny); v > 0.004 {
		lanes = append(lanes, moneyLane{inCNY: true, amount: v})
	}
	return lanes
}

func exceedsLimit(amount, limit float64) bool {
	if limit < 0 {
		limit = 0
	}
	return roundMoney(amount)-roundMoney(limit) > 0.004
}

func checkLanesWithinLimit(side string, usd, cny, limitUSD, limitCNY float64) error {
	if exceedsLimit(usd, limitUSD) || exceedsLimit(cny, limitCNY) {
		return &CashAmountExceedsError{
			Side:         side,
			RemainingUSD: roundMoney(max(limitUSD, 0)),
			RemainingCNY: roundMoney(max(limitCNY, 0)),
		}
	}
	return nil
}

// lockCashSourceTx: bir tracking/transferga parallel to'lovlarni ketma-ket qiladi.
func lockCashSourceTx(ctx context.Context, tx *sql.Tx, trackingID, transferID int64) error {
	if !hasExclusiveCashSource(trackingID, transferID) {
		return ErrInvalidCashMovement
	}
	query := `SELECT id FROM trackings WHERE id = $1 FOR UPDATE`
	id := trackingID
	if transferID > 0 {
		query = `SELECT id FROM warehouse_transfers WHERE id = $1 FOR UPDATE`
		id = transferID
	}
	var locked int64
	err := tx.QueryRowContext(ctx, query, id).Scan(&locked)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrInvalidCashMovement
	}
	return err
}

type partyPayParams struct {
	Side       string // agent | warehouse
	PartyID    int64  // agent_id yoki warehouse_id
	TrackingID int64
	TransferID int64
	ZayavkaID  int64
	AmountUSD  float64
	AmountCNY  float64
	ReceiverID int64 // >0: faqat shu mijoz hisobidan; 0: mijozlarga FIFO
	// FromAgentAdvance: kassa chiqimi emas, agent avansidan (agent_advance_apply).
	FromAgentAdvance bool
	IdempotencyKey   string
	Comment          string
	CreatedBy        int64
}

// payPartyLanesTx: har valyuta uchun ledger minus + kassa chiqimi + mijoz cross_settle.
// Birinchi chiqim root; qolgan barcha yozuvlar unga bog'lanadi (void butun guruhni bekor qiladi).
func (r *Repo) payPartyLanesTx(ctx context.Context, tx *sql.Tx, p partyPayParams) ([]int64, error) {
	lanes := moneyLanes(p.AmountUSD, p.AmountCNY)
	if len(lanes) == 0 || p.PartyID <= 0 {
		return nil, ErrInvalidCashMovement
	}
	ids := make([]int64, 0, 4)
	var rootID int64
	for _, lane := range lanes {
		usd, cny := exclusiveCurrencyAmounts(lane.inCNY, lane.amount)
		comment := strings.TrimSpace(p.Comment)
		var (
			ledgerID, whLedgerID, agentID, warehouseID int64
			kind                                       string
			err                                        error
		)
		if p.Side == models.CashSettleSideAgent {
			kind, agentID = models.CashKindAgentPaymentOut, p.PartyID
			if p.FromAgentAdvance {
				kind = models.CashKindAgentAdvanceApply
			}
			ledgerID, err = r.insertAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
				AgentID: p.PartyID, EntryType: models.AgentLedgerEntryTypeAgentPayment,
				Direction: models.AgentLedgerDirectionMinus, Currency: lane.currency(),
				AmountUSD: usd, AmountCNY: cny,
				TrackingID: p.TrackingID, WarehouseTransferID: p.TransferID, ZayavkaID: p.ZayavkaID,
				Comment: comment, CreatedBy: p.CreatedBy,
			})
		} else {
			kind, warehouseID = models.CashKindWarehousePaymentOut, p.PartyID
			whLedgerID, err = r.insertWarehouseLedgerEntryTx(ctx, tx, models.WarehouseLedgerEntry{
				WarehouseID: p.PartyID, EntryType: models.WarehouseLedgerEntryTypePayment,
				Direction: models.WarehouseLedgerDirectionMinus, Currency: lane.currency(),
				AmountUSD: usd, AmountCNY: cny,
				TrackingID: p.TrackingID, WarehouseTransferID: p.TransferID, ZayavkaID: p.ZayavkaID,
				Comment: comment, CreatedBy: p.CreatedBy,
			})
		}
		if err != nil {
			return nil, err
		}
		key := ""
		if rootID == 0 {
			key = p.IdempotencyKey
		}
		id, err := r.insertCashMovementTx(ctx, tx, cashInsertParams{
			Kind: kind, Direction: models.CashMovementDirectionOut, Currency: lane.currency(),
			AmountUSD: usd, AmountCNY: cny,
			AgentID: agentID, WarehouseID: warehouseID, ZayavkaID: p.ZayavkaID,
			TrackingID: p.TrackingID, WarehouseTransferID: p.TransferID,
			AgentLedgerEntryID: ledgerID, WarehouseLedgerEntryID: whLedgerID,
			ParentMovementID: rootID, IdempotencyKey: key,
			Comment: comment, CreatedBy: p.CreatedBy,
		})
		if err != nil {
			return nil, err
		}
		if rootID == 0 {
			rootID = id
		}
		ids = append(ids, id)

		if p.ReceiverID > 0 {
			childID, err := r.insertReceiverCrossSettleTx(
				ctx, tx, p.ReceiverID, p.TrackingID, p.TransferID, p.ZayavkaID, rootID,
				p.Side, lane.inCNY, lane.amount, 0, comment, p.CreatedBy,
			)
			if err != nil {
				return nil, err
			}
			if childID > 0 {
				ids = append(ids, childID)
			}
			continue
		}
		childIDs, err := r.applyClientCrossSettleTx(
			ctx, tx, p.TrackingID, p.TransferID, rootID,
			p.Side, lane.inCNY, lane.amount, 0, comment, p.CreatedBy,
		)
		if err != nil {
			return nil, err
		}
		ids = append(ids, childIDs...)
	}
	return ids, nil
}

// PayForReceiver: kompaniya mijoz balansidan uning tracking/transferi bo'yicha agent va/yoki omborga to'laydi.
// Kassa chiqimi bo'ladi, mijoz balansi kamayadi (yetmasa — qarz). Summa qoldiqdan oshsa xato.
func (r *Repo) PayForReceiver(
	ctx context.Context, request models.ReceiverPayRequest, createdBy int64,
) (models.CreateCashMovementResult, error) {
	if request.ReceiverID <= 0 || !hasExclusiveCashSource(request.TrackingID, request.WarehouseTransferID) {
		return models.CreateCashMovementResult{}, ErrInvalidCashMovement
	}
	_, agentUSD, agentCNY, err := moneyAmounts(request.AgentUSD, request.AgentCNY)
	if err != nil {
		return models.CreateCashMovementResult{}, err
	}
	_, whUSD, whCNY, err := moneyAmounts(request.WarehouseUSD, request.WarehouseCNY)
	if err != nil {
		return models.CreateCashMovementResult{}, err
	}
	payAgent := len(moneyLanes(agentUSD, agentCNY)) > 0
	payWarehouse := len(moneyLanes(whUSD, whCNY)) > 0
	if !payAgent && !payWarehouse {
		return models.CreateCashMovementResult{}, ErrInvalidMoneyInput
	}
	key := strings.TrimSpace(request.IdempotencyKey)
	if existing, ok, err := r.cashResultByIdempotencyKey(ctx, key); err != nil || ok {
		return existing, err
	}

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.CreateCashMovementResult{}, err
	}
	defer tx.Rollback()

	ids, err := r.payForReceiverTx(ctx, tx, request, key, agentUSD, agentCNY, whUSD, whCNY, createdBy)
	if err != nil {
		return r.idempotentRetryOrError(ctx, key, err)
	}
	if err := tx.Commit(); err != nil {
		return r.idempotentRetryOrError(ctx, key, err)
	}
	return r.loadCashMovements(ctx, ids)
}

func (r *Repo) payForReceiverTx(
	ctx context.Context, tx *sql.Tx, request models.ReceiverPayRequest, key string,
	agentUSD, agentCNY, whUSD, whCNY float64, createdBy int64,
) ([]int64, error) {
	trackingID, transferID := request.TrackingID, request.WarehouseTransferID
	if err := lockCashSourceTx(ctx, tx, trackingID, transferID); err != nil {
		return nil, err
	}
	if _, err := tx.ExecContext(ctx,
		`SELECT id FROM receivers WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`, request.ReceiverID,
	); err != nil {
		return nil, err
	}
	if err := ensureReceiverExistsTx(ctx, tx, request.ReceiverID); err != nil {
		return nil, err
	}
	_, zayavkaID, err := r.loadReceiverSettleContextTx(ctx, tx, trackingID, transferID, request.ReceiverID)
	if err != nil {
		return nil, err
	}
	agentID, warehouseID, err := r.loadSourcePartyIDsTx(ctx, tx, trackingID, transferID)
	if err != nil {
		return nil, err
	}

	type sidePay struct {
		side     string
		partyID  int64
		usd, cny float64
	}
	pays := make([]sidePay, 0, 2)
	if len(moneyLanes(agentUSD, agentCNY)) > 0 {
		pays = append(pays, sidePay{models.CashSettleSideAgent, agentID, agentUSD, agentCNY})
	}
	if len(moneyLanes(whUSD, whCNY)) > 0 {
		pays = append(pays, sidePay{models.CashSettleSideWarehouse, warehouseID, whUSD, whCNY})
	}

	// Avval hamma tomonni tekshiramiz — biror qism oshsa hech narsa yozilmaydi.
	for _, sp := range pays {
		if sp.partyID <= 0 {
			return nil, ErrInvalidCashMovement
		}
		var remUSD, remCNY float64
		if sp.side == models.CashSettleSideAgent {
			remUSD, remCNY, err = r.sourceAgentRemainingTx(ctx, tx, trackingID, transferID)
		} else {
			remUSD, remCNY, err = r.sourceWarehouseRemainingTx(ctx, tx, trackingID, transferID)
		}
		if err != nil {
			return nil, err
		}
		owedUSD, owedCNY, err := r.receiverOwedOnSourceTx(ctx, tx, trackingID, transferID, request.ReceiverID, sp.side)
		if err != nil {
			return nil, err
		}
		if err := checkLanesWithinLimit(sp.side, sp.usd, sp.cny, min(remUSD, owedUSD), min(remCNY, owedCNY)); err != nil {
			return nil, err
		}
	}

	ids := make([]int64, 0, 8)
	for _, sp := range pays {
		partKey := ""
		if len(ids) == 0 {
			partKey = key
		}
		partIDs, err := r.payPartyLanesTx(ctx, tx, partyPayParams{
			Side: sp.side, PartyID: sp.partyID,
			TrackingID: trackingID, TransferID: transferID, ZayavkaID: zayavkaID,
			AmountUSD: sp.usd, AmountCNY: sp.cny, ReceiverID: request.ReceiverID,
			IdempotencyKey: partKey, Comment: request.Comment, CreatedBy: createdBy,
		})
		if err != nil {
			return nil, err
		}
		ids = append(ids, partIDs...)
	}
	// Agent va ombor qismlari bitta guruh: void hammasini birga bekor qiladi.
	if err := r.reparentCashGroupTx(ctx, tx, ids); err != nil {
		return nil, err
	}
	return ids, nil
}

// reparentCashGroupTx: ids[0] root bo'ladi, qolganlar to'g'ridan-to'g'ri unga bog'lanadi.
func (r *Repo) reparentCashGroupTx(ctx context.Context, tx *sql.Tx, ids []int64) error {
	if len(ids) < 2 {
		return nil
	}
	_, err := tx.ExecContext(ctx,
		`UPDATE cash_movements SET parent_movement_id = $1 WHERE id = ANY($2) AND id <> $1`,
		ids[0], ids[1:],
	)
	return err
}

// cashResultByIdempotencyKey: kalit bilan oldin yaratilgan guruh bo'lsa, uni qaytaradi.
func (r *Repo) cashResultByIdempotencyKey(ctx context.Context, key string) (models.CreateCashMovementResult, bool, error) {
	if key == "" {
		return models.CreateCashMovementResult{}, false, nil
	}
	var rootID int64
	err := r.store.db.QueryRowContext(ctx,
		`SELECT id FROM cash_movements WHERE idempotency_key = $1`, key,
	).Scan(&rootID)
	if errors.Is(err, sql.ErrNoRows) {
		return models.CreateCashMovementResult{}, false, nil
	}
	if err != nil {
		return models.CreateCashMovementResult{}, false, err
	}
	rows, err := r.store.db.QueryContext(ctx,
		`SELECT id FROM cash_movements WHERE id = $1 OR parent_movement_id = $1 ORDER BY (id <> $1), id`, rootID,
	)
	if err != nil {
		return models.CreateCashMovementResult{}, false, err
	}
	ids := make([]int64, 0, 4)
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			rows.Close()
			return models.CreateCashMovementResult{}, false, err
		}
		ids = append(ids, id)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return models.CreateCashMovementResult{}, false, err
	}
	result, err := r.loadCashMovements(ctx, ids)
	return result, true, err
}

// idempotentRetryOrError: parallel takroriy so'rov unique indeksga urilsa — birinchisining natijasi.
func (r *Repo) idempotentRetryOrError(ctx context.Context, key string, err error) (models.CreateCashMovementResult, error) {
	var pgErr *pgconn.PgError
	if key != "" && errors.As(err, &pgErr) && pgErr.Code == "23505" {
		if existing, ok, lookupErr := r.cashResultByIdempotencyKey(ctx, key); lookupErr == nil && ok {
			return existing, nil
		}
	}
	return models.CreateCashMovementResult{}, err
}
