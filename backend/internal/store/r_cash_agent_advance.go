package store

import (
	"context"
	"database/sql"
	"errors"

	"logistics-backend/internal/models"
)

var ErrAgentAdvanceInUse = errors.New("agent advance already used")

type rowQuerier interface {
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

// agentAdvanceBalance: agentga berilgan avans − avansdan qilingan to'lovlar (valyutalar alohida).
func agentAdvanceBalance(ctx context.Context, q rowQuerier, agentID int64) (usd, cny float64, err error) {
	err = q.QueryRowContext(ctx,
		`SELECT COALESCE(SUM(CASE WHEN kind = $2 THEN amount_usd ELSE -amount_usd END), 0),
		        COALESCE(SUM(CASE WHEN kind = $2 THEN amount_cny ELSE -amount_cny END), 0)
		 FROM cash_movements
		 WHERE agent_id = $1 AND voided_at IS NULL AND kind IN ($2, $3)`,
		agentID, models.CashKindAgentAdvanceGrant, models.CashKindAgentAdvanceApply,
	).Scan(&usd, &cny)
	if err != nil {
		return 0, 0, err
	}
	return roundMoney(usd), roundMoney(cny), nil
}

// listAgentAdvances: qoldig'i bor agentlar avansi.
func (r *Repo) listAgentAdvances(ctx context.Context) ([]models.PartyAdvanceBalance, error) {
	rows, err := r.store.db.QueryContext(ctx,
		`SELECT a.id, a.name,
		        COALESCE(SUM(CASE WHEN m.kind = $1 THEN m.amount_usd ELSE -m.amount_usd END), 0),
		        COALESCE(SUM(CASE WHEN m.kind = $1 THEN m.amount_cny ELSE -m.amount_cny END), 0)
		 FROM cash_movements m
		 JOIN agents a ON a.id = m.agent_id
		 WHERE m.voided_at IS NULL AND m.kind IN ($1, $2)
		 GROUP BY a.id, a.name
		 ORDER BY a.name`,
		models.CashKindAgentAdvanceGrant, models.CashKindAgentAdvanceApply,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]models.PartyAdvanceBalance, 0)
	for rows.Next() {
		var item models.PartyAdvanceBalance
		if err := rows.Scan(&item.ID, &item.Name, &item.BalanceUSD, &item.BalanceCNY); err != nil {
			return nil, err
		}
		item.BalanceUSD, item.BalanceCNY = roundMoney(item.BalanceUSD), roundMoney(item.BalanceCNY)
		if item.BalanceUSD > 0.004 || item.BalanceCNY > 0.004 {
			items = append(items, item)
		}
	}
	return items, rows.Err()
}

// sumAgentAdvances: agentID > 0 bo'lsa faqat shu agent, aks holda barcha agentlar avansi yig'indisi.
func sumAgentAdvances(advances []models.PartyAdvanceBalance, agentID int64) (usd, cny float64) {
	for _, item := range advances {
		if agentID > 0 && item.ID != agentID {
			continue
		}
		usd += max(item.BalanceUSD, 0)
		cny += max(item.BalanceCNY, 0)
	}
	return roundMoney(usd), roundMoney(cny)
}

// lockAgentTx: bir agent avansidan parallel to'lovlarni ketma-ket qiladi.
func lockAgentTx(ctx context.Context, tx *sql.Tx, agentID int64) error {
	var locked int64
	err := tx.QueryRowContext(ctx,
		`SELECT id FROM agents WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`, agentID,
	).Scan(&locked)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrInvalidCashMovement
	}
	return err
}

// createAgentAdvanceGrantTx: agentga oldindan pul berildi — kassa chiqimi, agent ledgeriga tegmaydi.
// USD va CNY bo'lsa — ikki qator (root + bola).
func (r *Repo) createAgentAdvanceGrantTx(
	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,
	amountUSD, amountCNY float64, createdBy int64,
) ([]int64, error) {
	if request.AgentID <= 0 || request.ReceiverID != 0 || request.WarehouseID != 0 ||
		request.TrackingID != 0 || request.WarehouseTransferID != 0 {
		return nil, ErrInvalidCashMovement
	}
	if err := ensureAgentExistsTx(ctx, tx, request.AgentID); err != nil {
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
			Kind: models.CashKindAgentAdvanceGrant, Direction: models.CashMovementDirectionOut,
			Currency: lane.currency(), AmountUSD: usd, AmountCNY: cny,
			AgentID: request.AgentID, ParentMovementID: rootID, IdempotencyKey: key,
			Comment: request.Comment, CreatedBy: createdBy,
		})
		if err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, nil
}

// payFromAgentAdvanceTx: agent avansidan tanlangan mijozning tracking/transfer ulushi yopiladi.
// Kassa o'zgarmaydi (pul avans berilganda chiqqan); agent qarzi va mijoz balansi kamayadi.
func (r *Repo) payFromAgentAdvanceTx(
	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,
	amountUSD, amountCNY float64, createdBy int64,
) ([]int64, error) {
	trackingID, transferID := request.TrackingID, request.WarehouseTransferID
	if request.AgentID <= 0 || request.ReceiverID <= 0 || request.WarehouseID != 0 ||
		!hasExclusiveCashSource(trackingID, transferID) {
		return nil, ErrInvalidCashMovement
	}
	if err := lockAgentTx(ctx, tx, request.AgentID); err != nil {
		return nil, err
	}
	if err := lockCashSourceTx(ctx, tx, trackingID, transferID); err != nil {
		return nil, err
	}
	sourceAgentID, _, err := r.loadSourcePartyIDsTx(ctx, tx, trackingID, transferID)
	if err != nil {
		return nil, err
	}
	if sourceAgentID != request.AgentID {
		return nil, ErrInvalidCashMovement
	}
	if err := ensureReceiverExistsTx(ctx, tx, request.ReceiverID); err != nil {
		return nil, err
	}
	_, zayavkaID, err := r.loadReceiverSettleContextTx(ctx, tx, trackingID, transferID, request.ReceiverID)
	if err != nil {
		return nil, err
	}
	remUSD, remCNY, err := r.sourceAgentRemainingTx(ctx, tx, trackingID, transferID)
	if err != nil {
		return nil, err
	}
	owedUSD, owedCNY, err := r.receiverOwedOnSourceTx(
		ctx, tx, trackingID, transferID, request.ReceiverID, models.CashSettleSideAgent,
	)
	if err != nil {
		return nil, err
	}
	if err := checkLanesWithinLimit(
		models.CashSettleSideAgent, amountUSD, amountCNY, min(remUSD, owedUSD), min(remCNY, owedCNY),
	); err != nil {
		return nil, err
	}
	advanceUSD, advanceCNY, err := agentAdvanceBalance(ctx, tx, request.AgentID)
	if err != nil {
		return nil, err
	}
	if err := checkLanesWithinLimit(
		models.CashLimitSideAgentAdvance, amountUSD, amountCNY, advanceUSD, advanceCNY,
	); err != nil {
		return nil, err
	}
	return r.payPartyLanesTx(ctx, tx, partyPayParams{
		Side: models.CashSettleSideAgent, PartyID: request.AgentID, FromAgentAdvance: true,
		TrackingID: trackingID, TransferID: transferID, ZayavkaID: zayavkaID,
		AmountUSD: amountUSD, AmountCNY: amountCNY, ReceiverID: request.ReceiverID,
		IdempotencyKey: request.IdempotencyKey, Comment: request.Comment, CreatedBy: createdBy,
	})
}
