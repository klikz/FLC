package store

import (
	"context"
	"database/sql"
	"errors"

	"logistics-backend/internal/models"
)

func hasExclusiveCashSource(trackingID, transferID int64) bool {
	return (trackingID > 0) != (transferID > 0)
}

func (r *Repo) loadReceiverSettleContextTx(
	ctx context.Context, tx *sql.Tx, trackingID, transferID, receiverID int64,
) (agentID, zayavkaID int64, err error) {
	if trackingID > 0 {
		return r.loadTrackingSettleContextTx(ctx, tx, trackingID, receiverID)
	}
	return r.loadTransferSettleContextTx(ctx, tx, transferID, receiverID)
}

func (r *Repo) loadTransferSettleContextTx(
	ctx context.Context, tx *sql.Tx, transferID, receiverID int64,
) (agentID, zayavkaID int64, err error) {
	err = tx.QueryRowContext(ctx,
		`SELECT COALESCE(t.agent_id, 0), COALESCE((
			SELECT tl.zayavka_id
			FROM warehouse_transfer_lines tl
			JOIN zayavkas rz ON rz.id = tl.zayavka_id
			WHERE tl.transfer_id = $1 AND rz.receiver_id = $2
			ORDER BY tl.id
			LIMIT 1
		), 0)
		 FROM warehouse_transfers t
		 WHERE t.id = $1`,
		transferID, receiverID,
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
				FROM warehouse_transfer_lines tl
				JOIN zayavkas rz ON rz.id = tl.zayavka_id
				WHERE tl.transfer_id = $1 AND rz.receiver_id = $2
			)`, transferID, receiverID,
		).Scan(&onCargo); err != nil {
			return 0, 0, err
		}
		if !onCargo {
			return 0, 0, ErrInvalidCashMovement
		}
	}
	return agentID, zayavkaID, nil
}

// settleReceiverTrackingPaymentTx: avval oldindan (advance_apply), qolgani asosiy to'lov (tracking_in).
func (r *Repo) settleReceiverTrackingPaymentTx(
	ctx context.Context, tx *sql.Tx, request models.CreateCashMovementRequest,
	amountUSD, usdCnyRate, amountCNY float64, createdBy int64,
) ([]int64, error) {
	if request.ReceiverID <= 0 || request.AgentID != 0 ||
		!hasExclusiveCashSource(request.TrackingID, request.WarehouseTransferID) {
		return nil, ErrInvalidCashMovement
	}
	var owedUSD, agentRem float64
	var err error
	if request.TrackingID > 0 {
		owedUSD, _, err = r.receiverOwedOnTrackingTx(ctx, tx, request.TrackingID, request.ReceiverID)
		if err != nil {
			return nil, err
		}
		agentRem, err = r.trackingAgentRemainingTx(ctx, tx, request.TrackingID)
	} else {
		owedUSD, _, err = r.receiverOwedOnTransferTx(ctx, tx, request.WarehouseTransferID, request.ReceiverID)
		if err != nil {
			return nil, err
		}
		agentRem, err = r.transferAgentRemainingTx(ctx, tx, request.WarehouseTransferID)
	}
	if err != nil {
		return nil, err
	}
	settleUSD, excessUSD := clampSettle(amountUSD, owedUSD)
	settleIDs := make([]int64, 0, 2)
	ids := make([]int64, 0, 3)

	if settleUSD > 0.004 {
		availUSD, _, err := r.receiverAdvanceBalanceTx(ctx, tx, request.ReceiverID)
		if err != nil {
			return nil, err
		}
		fromAdvance, fromCash := splitAdvanceThenCash(settleUSD, availUSD)
		ledgerApply, ledgerCash := splitLedger(fromAdvance, fromCash, ledgerBudget(settleUSD, agentRem))
		if fromAdvance > 0.004 {
			advCNY := toCNY(fromAdvance, usdCnyRate)
			id, err := r.createReceiverAdvanceApplyTx(
				ctx, tx, request, fromAdvance, usdCnyRate, advCNY, createdBy, 0, ledgerApply,
			)
			if err != nil {
				return nil, err
			}
			settleIDs = append(settleIDs, id)
		}
		if fromCash > 0.004 {
			cashCNY := toCNY(fromCash, usdCnyRate)
			id, err := r.createReceiverTrackingInTx(
				ctx, tx, request, fromCash, usdCnyRate, cashCNY, createdBy, 0, ledgerCash,
			)
			if err != nil {
				return nil, err
			}
			settleIDs = append(settleIDs, id)
		}
	}

	ids = append(ids, settleIDs...)
	if excessUSD > 0.004 {
		advReq := request
		advReq.TrackingID = 0
		advReq.WarehouseTransferID = 0
		advReq.AgentID = 0
		id, err := r.createReceiverAdvanceInTx(
			ctx, tx, advReq, excessUSD, usdCnyRate, toCNY(excessUSD, usdCnyRate), createdBy,
		)
		if err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	if len(ids) == 0 {
		return nil, ErrInvalidCashMovement
	}
	if err := r.linkCashMovementSiblingsTx(ctx, tx, settleIDs, false); err != nil {
		return nil, err
	}
	return ids, nil
}

func siblingLinkPlan(ids []int64, lastIsRoot bool) (root int64, children []int64) {
	if len(ids) < 2 {
		return 0, nil
	}
	if lastIsRoot {
		return ids[len(ids)-1], ids[:len(ids)-1]
	}
	return ids[0], ids[1:]
}

func (r *Repo) linkCashMovementSiblingsTx(ctx context.Context, tx *sql.Tx, ids []int64, lastIsRoot bool) error {
	root, children := siblingLinkPlan(ids, lastIsRoot)
	if root <= 0 {
		return nil
	}
	for _, id := range children {
		if id <= 0 || id == root {
			continue
		}
		if _, err := tx.ExecContext(ctx,
			`UPDATE cash_movements SET parent_movement_id = $1 WHERE id = $2`,
			root, id,
		); err != nil {
			return err
		}
	}
	return nil
}

type receiverAdvanceApplyTarget struct {
	ReceiverID int64
	AmountUSD  float64
	AmountCNY  float64
	ZayavkaID  int64
}

// listTrackingAdvanceApplyTargetsTx: trackingdagi mijozlar uchun oldindandan yechiladigan summalar.
func (r *Repo) listTrackingAdvanceApplyTargetsTx(
	ctx context.Context, tx *sql.Tx, trackingID int64, usdCnyRate float64,
) ([]receiverAdvanceApplyTarget, error) {
	rows, err := tx.QueryContext(ctx,
		`WITH cargo AS (
			SELECT rz.receiver_id,
			       MIN(c.zayavka_id) AS zayavka_id,
			       SUM(COALESCE(tci.amount_usd, 0)) AS charged_usd,
			       SUM(COALESCE(tci.amount_cny, 0)) AS charged_cny
			FROM tracking_cargo_items tci
			JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			JOIN zayavkas rz ON rz.id = c.zayavka_id
			WHERE tci.tracking_id = $1 AND rz.receiver_id IS NOT NULL
			GROUP BY rz.receiver_id
		),
		paid AS (
			SELECT receiver_id,
			       SUM(amount_usd) AS paid_usd,
			       SUM(amount_cny) AS paid_cny
			FROM cash_movements
			WHERE voided_at IS NULL
			  AND tracking_id = $1
			  AND receiver_id IS NOT NULL
			  AND kind IN ($2, $3)
			GROUP BY receiver_id
		),
		advance AS (
			SELECT receiver_id,
			       COALESCE(SUM(CASE WHEN kind = $4 THEN amount_usd WHEN kind = $3 THEN -amount_usd ELSE 0 END), 0) AS avail_usd,
			       COALESCE(SUM(CASE WHEN kind = $4 THEN amount_cny WHEN kind = $3 THEN -amount_cny ELSE 0 END), 0) AS avail_cny
			FROM cash_movements
			WHERE voided_at IS NULL
			  AND receiver_id IN (SELECT receiver_id FROM cargo)
			  AND kind IN ($4, $3)
			GROUP BY receiver_id
		)
		SELECT c.receiver_id, c.zayavka_id,
		       GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0) AS remaining_usd,
		       GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0) AS remaining_cny,
		       COALESCE(a.avail_usd, 0) AS avail_usd,
		       COALESCE(a.avail_cny, 0) AS avail_cny
		FROM cargo c
		LEFT JOIN paid p ON p.receiver_id = c.receiver_id
		LEFT JOIN advance a ON a.receiver_id = c.receiver_id
		WHERE GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0) > 0.004
		  AND COALESCE(a.avail_usd, 0) > 0.004
		ORDER BY c.receiver_id`,
		trackingID,
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindReceiverAdvanceIn,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]receiverAdvanceApplyTarget, 0)
	for rows.Next() {
		var (
			receiverID, zayavkaID      int64
			remainingUSD, remainingCNY float64
			availUSD, availCNY         float64
		)
		if err := rows.Scan(&receiverID, &zayavkaID, &remainingUSD, &remainingCNY, &availUSD, &availCNY); err != nil {
			return nil, err
		}
		applyUSD := roundMoney(remainingUSD)
		if availUSD < applyUSD {
			applyUSD = roundMoney(availUSD)
		}
		if applyUSD <= 0.004 {
			continue
		}
		applyCNY := toCNY(applyUSD, usdCnyRate)
		if remainingCNY < applyCNY {
			applyCNY = roundMoney(remainingCNY)
		}
		if availCNY < applyCNY {
			applyCNY = roundMoney(availCNY)
		}
		out = append(out, receiverAdvanceApplyTarget{
			ReceiverID: receiverID,
			AmountUSD:  applyUSD,
			AmountCNY:  applyCNY,
			ZayavkaID:  zayavkaID,
		})
	}
	return out, rows.Err()
}

// applyTrackingReceiverAdvancesTx: chiqim oldidan mijoz oldindan to'lovlarini yechadi.
func (r *Repo) applyTrackingReceiverAdvancesTx(
	ctx context.Context, tx *sql.Tx, trackingID int64, usdCnyRate float64, comment string, createdBy int64,
) (ids []int64, appliedUSD float64, err error) {
	targets, err := r.listTrackingAdvanceApplyTargetsTx(ctx, tx, trackingID, usdCnyRate)
	if err != nil {
		return nil, 0, err
	}
	ids = make([]int64, 0, len(targets))
	for _, t := range targets {
		id, err := r.createReceiverAdvanceApplyTx(ctx, tx, models.CreateCashMovementRequest{
			Kind:       models.CashKindReceiverAdvanceApply,
			ReceiverID: t.ReceiverID,
			TrackingID: trackingID,
			ZayavkaID:  t.ZayavkaID,
			Comment:    comment,
		}, t.AmountUSD, usdCnyRate, t.AmountCNY, createdBy, 0, t.AmountUSD)
		if err != nil {
			return nil, 0, err
		}
		ids = append(ids, id)
		appliedUSD += t.AmountUSD
	}
	return ids, roundMoney(appliedUSD), nil
}

func (r *Repo) trackingAgentRemainingTx(ctx context.Context, tx *sql.Tx, trackingID int64) (float64, error) {
	var remaining float64
	err := tx.QueryRowContext(ctx,
		`SELECT round((COALESCE(e.charged_usd, 0) - COALESCE(p.paid_usd, 0))::numeric, 2)::float8
		 FROM (SELECT 1) dummy
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS charged_usd
			FROM agent_ledger_entries
			WHERE entry_type = 'tracking_charge' AND voided_at IS NULL AND tracking_id = $1
			GROUP BY tracking_id
		 ) e ON true
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS paid_usd
			FROM cash_movements
			WHERE voided_at IS NULL AND tracking_id = $1
			  AND kind IN ($2, $3, $4, $5)
			GROUP BY tracking_id
		 ) p ON true`,
		trackingID,
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindAgentPaymentOut,
		models.CashKindAgentAdvanceApply,
	).Scan(&remaining)
	if err != nil {
		return 0, err
	}
	return roundMoney(remaining), nil
}

func (r *Repo) transferAgentRemainingTx(ctx context.Context, tx *sql.Tx, transferID int64) (float64, error) {
	var remaining float64
	err := tx.QueryRowContext(ctx,
		`SELECT round((COALESCE(e.charged_usd, 0) - COALESCE(p.paid_usd, 0))::numeric, 2)::float8
		 FROM (SELECT 1) dummy
		 LEFT JOIN (
			SELECT warehouse_transfer_id, SUM(amount_usd) AS charged_usd
			FROM agent_ledger_entries
			WHERE entry_type = 'transfer_charge' AND voided_at IS NULL AND warehouse_transfer_id = $1
			GROUP BY warehouse_transfer_id
		 ) e ON true
		 LEFT JOIN (
			SELECT warehouse_transfer_id, SUM(amount_usd) AS paid_usd
			FROM cash_movements
			WHERE voided_at IS NULL AND warehouse_transfer_id = $1
			  AND kind IN ($2, $3, $4, $5)
			GROUP BY warehouse_transfer_id
		 ) p ON true`,
		transferID,
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindAgentPaymentOut,
		models.CashKindAgentAdvanceApply,
	).Scan(&remaining)
	if err != nil {
		return 0, err
	}
	return roundMoney(remaining), nil
}
