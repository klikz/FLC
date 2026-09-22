package store

import (
	"context"
	"database/sql"
	"errors"
	"strings"

	"logistics-backend/internal/models"
)

func hasExclusiveCashSource(trackingID, transferID int64) bool {
	return (trackingID > 0) != (transferID > 0)
}

// unpaidCashSource — mijozning bitta to'lanmagan tracking/transfer pozitsiyasi.
type unpaidCashSource struct {
	Kind         string
	SourceID     int64
	RemainingUSD float64
	RemainingCNY float64
	ZayavkaID    int64
}

// advanceApplyAllocation — oldindan qoldiqdan qarzga yechiladigan summa (XOR valyuta).
type advanceApplyAllocation struct {
	Kind      string
	SourceID  int64
	AmountUSD float64
	AmountCNY float64
	ZayavkaID int64
}

// allocateAdvanceToUnpaid: FIFO — eng eski qarz avval; ortiqcha leftover.
// inCNY=false → USD Remaining/Amount; inCNY=true → CNY.
func allocateAdvanceToUnpaid(amount float64, unpaid []unpaidCashSource, inCNY bool) (allocs []advanceApplyAllocation, leftover float64) {
	remaining := roundMoney(amount)
	if remaining < 0 {
		remaining = 0
	}
	allocs = make([]advanceApplyAllocation, 0)
	for _, u := range unpaid {
		if remaining <= 0.004 {
			break
		}
		owed := roundMoney(u.RemainingUSD)
		if inCNY {
			owed = roundMoney(u.RemainingCNY)
		}
		if owed <= 0.004 {
			continue
		}
		apply := owed
		if remaining < apply {
			apply = remaining
		}
		apply = roundMoney(apply)
		if apply <= 0.004 {
			continue
		}
		a := advanceApplyAllocation{
			Kind:      u.Kind,
			SourceID:  u.SourceID,
			ZayavkaID: u.ZayavkaID,
		}
		if inCNY {
			a.AmountCNY = apply
		} else {
			a.AmountUSD = apply
		}
		allocs = append(allocs, a)
		remaining = roundMoney(remaining - apply)
	}
	return allocs, remaining
}

func (r *Repo) loadSourcePartyIDsTx(
	ctx context.Context, tx *sql.Tx, trackingID, transferID int64,
) (agentID, warehouseID int64, err error) {
	if trackingID > 0 {
		err = tx.QueryRowContext(ctx,
			`SELECT COALESCE(agent_id, 0), COALESCE(warehouse_id, 0) FROM trackings WHERE id = $1`,
			trackingID,
		).Scan(&agentID, &warehouseID)
	} else if transferID > 0 {
		err = tx.QueryRowContext(ctx,
			`SELECT COALESCE(agent_id, 0), COALESCE(from_warehouse_id, 0)
			 FROM warehouse_transfers WHERE id = $1`,
			transferID,
		).Scan(&agentID, &warehouseID)
	} else {
		return 0, 0, ErrInvalidCashMovement
	}
	if errors.Is(err, sql.ErrNoRows) {
		return 0, 0, ErrInvalidCashMovement
	}
	return agentID, warehouseID, err
}

func (r *Repo) sourceAgentRemainingTx(
	ctx context.Context, tx *sql.Tx, trackingID, transferID int64,
) (usd, cny float64, err error) {
	if trackingID > 0 {
		return r.trackingAgentRemainingTx(ctx, tx, trackingID)
	}
	return r.transferAgentRemainingTx(ctx, tx, transferID)
}

func (r *Repo) sourceWarehouseRemainingTx(
	ctx context.Context, tx *sql.Tx, trackingID, transferID int64,
) (usd, cny float64, err error) {
	if trackingID > 0 {
		return r.trackingWarehouseRemainingTx(ctx, tx, trackingID)
	}
	return r.transferWarehouseRemainingTx(ctx, tx, transferID)
}

func settleLaneAmount(inCNY bool, usd, cny float64) float64 {
	if inCNY {
		return roundMoney(cny)
	}
	return roundMoney(usd)
}

func (r *Repo) insertCappedAgentPaymentTx(
	ctx context.Context, tx *sql.Tx,
	agentID, trackingID, transferID, zayavkaID int64,
	inCNY bool, settleAmt, usdCnyRate float64,
	comment string, createdBy int64,
) (int64, error) {
	if agentID <= 0 || settleAmt <= 0.004 {
		return 0, nil
	}
	remUSD, remCNY, err := r.sourceAgentRemainingTx(ctx, tx, trackingID, transferID)
	if err != nil {
		return 0, err
	}
	budget := ledgerBudget(settleAmt, settleLaneAmount(inCNY, remUSD, remCNY))
	if budget <= 0.004 {
		return 0, nil
	}
	ledUSD, ledCNY := exclusiveCurrencyAmounts(inCNY, budget)
	currency := CurrencyUSD
	if inCNY {
		currency = CurrencyCNY
	}
	return r.insertAgentLedgerEntryTx(ctx, tx, models.AgentLedgerEntry{
		AgentID: agentID, EntryType: models.AgentLedgerEntryTypeAgentPayment,
		Direction: models.AgentLedgerDirectionMinus, Currency: currency,
		AmountUSD: ledUSD, UsdCnyRate: usdCnyRate, AmountCNY: ledCNY,
		TrackingID: trackingID, WarehouseTransferID: transferID, ZayavkaID: zayavkaID,
		Comment: strings.TrimSpace(comment), CreatedBy: createdBy,
	})
}

func (r *Repo) insertCappedWarehousePaymentTx(
	ctx context.Context, tx *sql.Tx,
	warehouseID, trackingID, transferID, zayavkaID int64,
	inCNY bool, settleAmt, usdCnyRate float64,
	comment string, createdBy int64,
) (int64, error) {
	if warehouseID <= 0 || settleAmt <= 0.004 {
		return 0, nil
	}
	remUSD, remCNY, err := r.sourceWarehouseRemainingTx(ctx, tx, trackingID, transferID)
	if err != nil {
		return 0, err
	}
	budget := ledgerBudget(settleAmt, settleLaneAmount(inCNY, remUSD, remCNY))
	if budget <= 0.004 {
		return 0, nil
	}
	ledUSD, ledCNY := exclusiveCurrencyAmounts(inCNY, budget)
	currency := CurrencyUSD
	if inCNY {
		currency = CurrencyCNY
	}
	return r.insertWarehouseLedgerEntryTx(ctx, tx, models.WarehouseLedgerEntry{
		WarehouseID: warehouseID, EntryType: models.WarehouseLedgerEntryTypePayment,
		Direction: models.WarehouseLedgerDirectionMinus, Currency: currency,
		AmountUSD: ledUSD, UsdCnyRate: usdCnyRate, AmountCNY: ledCNY,
		TrackingID: trackingID, WarehouseTransferID: transferID, ZayavkaID: zayavkaID,
		Comment: strings.TrimSpace(comment), CreatedBy: createdBy,
	})
}

type unpaidReceiver struct {
	ReceiverID   int64
	ZayavkaID    int64
	RemainingUSD float64
	RemainingCNY float64
}

func allocateSettleToReceivers(amount float64, unpaid []unpaidReceiver, inCNY bool) []advanceApplyAllocation {
	sources := make([]unpaidCashSource, 0, len(unpaid))
	for _, u := range unpaid {
		sources = append(sources, unpaidCashSource{
			Kind:         "receiver",
			SourceID:     u.ReceiverID,
			RemainingUSD: u.RemainingUSD,
			RemainingCNY: u.RemainingCNY,
			ZayavkaID:    u.ZayavkaID,
		})
	}
	allocs, _ := allocateAdvanceToUnpaid(amount, sources, inCNY)
	return allocs
}

func (r *Repo) listSourceUnpaidReceiversTx(
	ctx context.Context, tx *sql.Tx, trackingID, transferID int64,
) ([]unpaidReceiver, error) {
	if !hasExclusiveCashSource(trackingID, transferID) {
		return nil, nil
	}
	var (
		rows *sql.Rows
		err  error
	)
	if trackingID > 0 {
		rows, err = tx.QueryContext(ctx,
			`WITH cargo AS (
				SELECT rz.receiver_id, MIN(c.zayavka_id) AS zayavka_id,
				       SUM(COALESCE(tci.amount_usd, 0)) AS charged_usd,
				       SUM(COALESCE(tci.amount_cny, 0)) AS charged_cny
				FROM tracking_cargo_items tci
				JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
				JOIN zayavkas rz ON rz.id = c.zayavka_id
				WHERE tci.tracking_id = $1 AND rz.receiver_id IS NOT NULL
				GROUP BY rz.receiver_id
			),
			paid AS (
				SELECT receiver_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
				FROM cash_movements
				WHERE voided_at IS NULL AND tracking_id = $1 AND receiver_id IS NOT NULL
				  AND kind IN ($2, $3, $4)
				GROUP BY receiver_id
			)
			SELECT c.receiver_id, c.zayavka_id,
			       round(GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0)::numeric, 2)::float8,
			       round(GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0)::numeric, 2)::float8
			FROM cargo c
			LEFT JOIN paid p ON p.receiver_id = c.receiver_id
			WHERE GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0) > 0.004
			   OR GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0) > 0.004
			ORDER BY c.zayavka_id, c.receiver_id`,
			trackingID,
			models.CashKindReceiverTrackingIn,
			models.CashKindReceiverAdvanceApply,
			models.CashKindReceiverCrossSettle,
		)
	} else {
		rows, err = tx.QueryContext(ctx,
			`WITH cargo AS (
				SELECT rz.receiver_id, MIN(tl.zayavka_id) AS zayavka_id,
				       SUM(COALESCE(tl.amount_usd, 0)) AS charged_usd,
				       SUM(COALESCE(tl.amount_cny, 0)) AS charged_cny
				FROM warehouse_transfer_lines tl
				JOIN zayavkas rz ON rz.id = tl.zayavka_id
				WHERE tl.transfer_id = $1 AND rz.receiver_id IS NOT NULL
				GROUP BY rz.receiver_id
			),
			paid AS (
				SELECT receiver_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
				FROM cash_movements
				WHERE voided_at IS NULL AND warehouse_transfer_id = $1 AND receiver_id IS NOT NULL
				  AND kind IN ($2, $3, $4)
				GROUP BY receiver_id
			)
			SELECT c.receiver_id, c.zayavka_id,
			       round(GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0)::numeric, 2)::float8,
			       round(GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0)::numeric, 2)::float8
			FROM cargo c
			LEFT JOIN paid p ON p.receiver_id = c.receiver_id
			WHERE GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0) > 0.004
			   OR GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0) > 0.004
			ORDER BY c.zayavka_id, c.receiver_id`,
			transferID,
			models.CashKindReceiverTrackingIn,
			models.CashKindReceiverAdvanceApply,
			models.CashKindReceiverCrossSettle,
		)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]unpaidReceiver, 0)
	for rows.Next() {
		var item unpaidReceiver
		if err := rows.Scan(&item.ReceiverID, &item.ZayavkaID, &item.RemainingUSD, &item.RemainingCNY); err != nil {
			return nil, err
		}
		item.RemainingUSD = roundMoney(item.RemainingUSD)
		item.RemainingCNY = roundMoney(item.RemainingCNY)
		out = append(out, item)
	}
	return out, rows.Err()
}

func (r *Repo) insertReceiverCrossSettleTx(
	ctx context.Context, tx *sql.Tx,
	receiverID, trackingID, transferID, zayavkaID, parentID int64,
	inCNY bool, amount, usdCnyRate float64,
	comment string, createdBy int64,
) (int64, error) {
	if receiverID <= 0 || amount <= 0.004 || !hasExclusiveCashSource(trackingID, transferID) {
		return 0, nil
	}
	usd, cny := exclusiveCurrencyAmounts(inCNY, amount)
	currency := CurrencyUSD
	if inCNY {
		currency = CurrencyCNY
	}
	return r.insertCashMovementTx(ctx, tx, cashInsertParams{
		Kind: models.CashKindReceiverCrossSettle, Direction: models.CashMovementDirectionOut,
		Currency: currency, AmountUSD: usd, UsdCnyRate: usdCnyRate, AmountCNY: cny,
		ReceiverID: receiverID, ZayavkaID: zayavkaID,
		TrackingID: trackingID, WarehouseTransferID: transferID,
		ParentMovementID: parentID, Comment: comment, CreatedBy: createdBy,
	})
}

func (r *Repo) applyClientCrossSettleTx(
	ctx context.Context, tx *sql.Tx,
	trackingID, transferID, parentID int64,
	inCNY bool, settleAmt, usdCnyRate float64,
	comment string, createdBy int64,
) ([]int64, error) {
	if settleAmt <= 0.004 {
		return nil, nil
	}
	unpaid, err := r.listSourceUnpaidReceiversTx(ctx, tx, trackingID, transferID)
	if err != nil {
		return nil, err
	}
	allocs := allocateSettleToReceivers(settleAmt, unpaid, inCNY)
	ids := make([]int64, 0, len(allocs))
	for _, a := range allocs {
		amt := a.AmountUSD
		if inCNY {
			amt = a.AmountCNY
		}
		id, err := r.insertReceiverCrossSettleTx(
			ctx, tx, a.SourceID, trackingID, transferID, a.ZayavkaID, parentID,
			inCNY, amt, usdCnyRate, comment, createdBy,
		)
		if err != nil {
			return nil, err
		}
		if id > 0 {
			ids = append(ids, id)
		}
	}
	return ids, nil
}

func (r *Repo) attachCashLedgerIDsTx(
	ctx context.Context, tx *sql.Tx, movementID, agentLedgerID, warehouseLedgerID int64,
) error {
	if movementID <= 0 {
		return nil
	}
	_, err := tx.ExecContext(ctx,
		`UPDATE cash_movements
		 SET agent_ledger_entry_id = COALESCE(NULLIF($2, 0), agent_ledger_entry_id),
		     warehouse_ledger_entry_id = COALESCE(NULLIF($3, 0), warehouse_ledger_entry_id)
		 WHERE id = $1`,
		movementID, agentLedgerID, warehouseLedgerID,
	)
	return err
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
	inCNY := normalizeCurrency(request.Currency) == CurrencyCNY ||
		(amountCNY > 0.004 && amountUSD <= 0.004)
	if inCNY {
		request.Currency = CurrencyCNY
	} else {
		request.Currency = CurrencyUSD
	}
	var owedUSD, owedCNY, agentRemUSD, agentRemCNY float64
	var err error
	side := normalizeSettleSide(request.SettleSide)
	if request.TrackingID > 0 {
		owedUSD, owedCNY, err = r.receiverOwedOnTrackingTx(ctx, tx, request.TrackingID, request.ReceiverID, side)
		if err != nil {
			return nil, err
		}
		if settleSideAllowsAgent(side) {
			agentRemUSD, agentRemCNY, err = r.trackingAgentRemainingTx(ctx, tx, request.TrackingID)
		}
	} else {
		owedUSD, owedCNY, err = r.receiverOwedOnTransferTx(ctx, tx, request.WarehouseTransferID, request.ReceiverID, side)
		if err != nil {
			return nil, err
		}
		if settleSideAllowsAgent(side) {
			agentRemUSD, agentRemCNY, err = r.transferAgentRemainingTx(ctx, tx, request.WarehouseTransferID)
		}
	}
	if err != nil {
		return nil, err
	}
	owed, agentRem, requested := owedUSD, agentRemUSD, amountUSD
	if inCNY {
		owed, agentRem, requested = owedCNY, agentRemCNY, amountCNY
	}
	settleAmt, excessAmt := clampSettle(requested, owed)
	settleIDs := make([]int64, 0, 2)
	ids := make([]int64, 0, 3)

	if settleAmt > 0.004 {
		availUSD, availCNY, err := r.receiverAdvanceBalanceTx(ctx, tx, request.ReceiverID)
		if err != nil {
			return nil, err
		}
		avail := availUSD
		if inCNY {
			avail = availCNY
		}
		fromAdvance, fromCash := splitAdvanceThenCash(settleAmt, avail)
		ledgerApply, ledgerCash := splitLedger(fromAdvance, fromCash, ledgerBudget(settleAmt, agentRem))
		if fromAdvance > 0.004 {
			advUSD, advCNY := exclusiveCurrencyAmounts(inCNY, fromAdvance)
			id, err := r.createReceiverAdvanceApplyTx(
				ctx, tx, request, advUSD, usdCnyRate, advCNY, createdBy, 0, ledgerApply,
			)
			if err != nil {
				return nil, err
			}
			settleIDs = append(settleIDs, id)
		}
		if fromCash > 0.004 {
			cashUSD, cashCNY := exclusiveCurrencyAmounts(inCNY, fromCash)
			id, err := r.createReceiverTrackingInTx(
				ctx, tx, request, cashUSD, usdCnyRate, cashCNY, createdBy, 0, ledgerCash,
			)
			if err != nil {
				return nil, err
			}
			settleIDs = append(settleIDs, id)
		}
	}

	ids = append(ids, settleIDs...)
	if excessAmt > 0.004 {
		advReq := request
		advReq.TrackingID = 0
		advReq.WarehouseTransferID = 0
		advReq.AgentID = 0
		excUSD, excessCNY := exclusiveCurrencyAmounts(inCNY, excessAmt)
		id, err := r.createReceiverAdvanceInTx(
			ctx, tx, advReq, excUSD, usdCnyRate, excessCNY, createdBy,
		)
		if err != nil {
			return nil, err
		}
		ids = append(ids, id)
		applyIDs, err := r.applyReceiverAdvanceToUnpaidTx(
			ctx, tx, request.ReceiverID, id, usdCnyRate, request.Comment, createdBy,
		)
		if err != nil {
			return nil, err
		}
		ids = append(ids, applyIDs...)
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
	ctx context.Context, tx *sql.Tx, trackingID int64,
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
			  AND kind IN ($2, $3, $5)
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
		WHERE (
		        GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0) > 0.004
		        AND COALESCE(a.avail_usd, 0) > 0.004
		      ) OR (
		        GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0) > 0.004
		        AND COALESCE(a.avail_cny, 0) > 0.004
		      )
		ORDER BY c.receiver_id`,
		trackingID,
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindReceiverAdvanceIn,
		models.CashKindReceiverCrossSettle,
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
			applyUSD = 0
		}
		applyCNY := roundMoney(remainingCNY)
		if availCNY < applyCNY {
			applyCNY = roundMoney(availCNY)
		}
		if applyCNY <= 0.004 {
			applyCNY = 0
		}
		if applyUSD <= 0.004 && applyCNY <= 0.004 {
			continue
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
	targets, err := r.listTrackingAdvanceApplyTargetsTx(ctx, tx, trackingID)
	if err != nil {
		return nil, 0, err
	}
	ids = make([]int64, 0, len(targets)*2)
	for _, t := range targets {
		base := models.CreateCashMovementRequest{
			Kind:       models.CashKindReceiverAdvanceApply,
			ReceiverID: t.ReceiverID,
			TrackingID: trackingID,
			ZayavkaID:  t.ZayavkaID,
			Comment:    comment,
		}
		if t.AmountUSD > 0.004 {
			req := base
			req.Currency = CurrencyUSD
			id, err := r.createReceiverAdvanceApplyTx(
				ctx, tx, req, t.AmountUSD, usdCnyRate, 0, createdBy, 0, t.AmountUSD,
			)
			if err != nil {
				return nil, 0, err
			}
			ids = append(ids, id)
			appliedUSD += t.AmountUSD
		}
		if t.AmountCNY > 0.004 {
			req := base
			req.Currency = CurrencyCNY
			id, err := r.createReceiverAdvanceApplyTx(
				ctx, tx, req, 0, usdCnyRate, t.AmountCNY, createdBy, 0, t.AmountCNY,
			)
			if err != nil {
				return nil, 0, err
			}
			ids = append(ids, id)
		}
	}
	return ids, roundMoney(appliedUSD), nil
}

func (r *Repo) applySourceReceiverAdvancesTx(
	ctx context.Context, tx *sql.Tx, trackingID, transferID int64,
	usdCnyRate float64, comment string, createdBy int64,
) ([]int64, error) {
	if !hasExclusiveCashSource(trackingID, transferID) {
		return nil, nil
	}
	unpaid, err := r.listSourceUnpaidReceiversTx(ctx, tx, trackingID, transferID)
	if err != nil {
		return nil, err
	}
	ids := make([]int64, 0)
	for _, u := range unpaid {
		availUSD, availCNY, err := r.receiverAdvanceBalanceTx(ctx, tx, u.ReceiverID)
		if err != nil {
			return nil, err
		}
		applyUSD := roundMoney(u.RemainingUSD)
		if availUSD < applyUSD {
			applyUSD = roundMoney(availUSD)
		}
		if applyUSD <= 0.004 {
			applyUSD = 0
		}
		applyCNY := roundMoney(u.RemainingCNY)
		if availCNY < applyCNY {
			applyCNY = roundMoney(availCNY)
		}
		if applyCNY <= 0.004 {
			applyCNY = 0
		}
		if applyUSD <= 0.004 && applyCNY <= 0.004 {
			continue
		}
		base := models.CreateCashMovementRequest{
			Kind:                models.CashKindReceiverAdvanceApply,
			ReceiverID:          u.ReceiverID,
			TrackingID:          trackingID,
			WarehouseTransferID: transferID,
			ZayavkaID:           u.ZayavkaID,
			Comment:             comment,
		}
		if applyUSD > 0.004 {
			req := base
			req.Currency = CurrencyUSD
			id, err := r.createReceiverAdvanceApplyTx(
				ctx, tx, req, applyUSD, usdCnyRate, 0, createdBy, 0, applyUSD,
			)
			if err != nil {
				return nil, err
			}
			ids = append(ids, id)
		}
		if applyCNY > 0.004 {
			req := base
			req.Currency = CurrencyCNY
			id, err := r.createReceiverAdvanceApplyTx(
				ctx, tx, req, 0, usdCnyRate, applyCNY, createdBy, 0, applyCNY,
			)
			if err != nil {
				return nil, err
			}
			ids = append(ids, id)
		}
	}
	return ids, nil
}

func (r *Repo) applyOutgoingCrossSettleTx(
	ctx context.Context, tx *sql.Tx,
	writeAgent, writeWarehouse bool,
	agentID, warehouseID, trackingID, transferID, zayavkaID, parentID int64,
	inCNY bool, settleAmt, usdCnyRate float64,
	comment string, createdBy int64,
) (agentLedgerID, warehouseLedgerID int64, childIDs []int64, err error) {
	if writeAgent {
		agentLedgerID, err = r.insertCappedAgentPaymentTx(
			ctx, tx, agentID, trackingID, transferID, zayavkaID,
			inCNY, settleAmt, usdCnyRate, comment, createdBy,
		)
		if err != nil {
			return 0, 0, nil, err
		}
	}
	if writeWarehouse {
		warehouseLedgerID, err = r.insertCappedWarehousePaymentTx(
			ctx, tx, warehouseID, trackingID, transferID, zayavkaID,
			inCNY, settleAmt, usdCnyRate, comment, createdBy,
		)
		if err != nil {
			return 0, 0, nil, err
		}
	}
	childIDs, err = r.applyClientCrossSettleTx(
		ctx, tx, trackingID, transferID, parentID, inCNY, settleAmt, usdCnyRate, comment, createdBy,
	)
	if err != nil {
		return 0, 0, nil, err
	}
	if err := r.attachCashLedgerIDsTx(ctx, tx, parentID, agentLedgerID, warehouseLedgerID); err != nil {
		return 0, 0, nil, err
	}
	return agentLedgerID, warehouseLedgerID, childIDs, nil
}

// listReceiverUnpaidSourcesTx: mijozning to'lanmagan tracking/transferlari (eski avval).
func (r *Repo) listReceiverUnpaidSourcesTx(
	ctx context.Context, tx *sql.Tx, receiverID int64,
) ([]unpaidCashSource, error) {
	if receiverID <= 0 {
		return nil, nil
	}
	rows, err := tx.QueryContext(ctx,
		`WITH cargo AS (
			SELECT 'tracking'::text AS kind, tci.tracking_id AS source_id,
			       rz.receiver_id, MIN(c.zayavka_id) AS zayavka_id,
			       SUM(COALESCE(tci.amount_usd, 0)) AS charged_usd,
			       SUM(COALESCE(tci.amount_cny, 0)) AS charged_cny
			FROM tracking_cargo_items tci
			JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			JOIN zayavkas rz ON rz.id = c.zayavka_id
			WHERE rz.receiver_id = $1
			GROUP BY tci.tracking_id, rz.receiver_id
			UNION ALL
			SELECT 'transfer', tl.transfer_id, rz.receiver_id, MIN(tl.zayavka_id),
			       SUM(COALESCE(tl.amount_usd, 0)),
			       SUM(COALESCE(tl.amount_cny, 0))
			FROM warehouse_transfer_lines tl
			JOIN zayavkas rz ON rz.id = tl.zayavka_id
			WHERE rz.receiver_id = $1
			GROUP BY tl.transfer_id, rz.receiver_id
		),
		paid AS (
			SELECT 'tracking'::text AS kind, tracking_id AS source_id, receiver_id,
			       SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM cash_movements
			WHERE voided_at IS NULL AND tracking_id IS NOT NULL AND receiver_id = $1
			  AND kind IN ($2, $3, $4)
			GROUP BY tracking_id, receiver_id
			UNION ALL
			SELECT 'transfer', warehouse_transfer_id, receiver_id,
			       SUM(amount_usd), SUM(amount_cny)
			FROM cash_movements
			WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL AND receiver_id = $1
			  AND kind IN ($2, $3, $4)
			GROUP BY warehouse_transfer_id, receiver_id
		)
		SELECT c.kind, c.source_id, c.zayavka_id,
		       round(GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0)::numeric, 2)::float8 AS remaining_usd,
		       round(GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0)::numeric, 2)::float8 AS remaining_cny
		FROM cargo c
		JOIN (
			SELECT 'tracking'::text AS kind, t.id AS source_id, t.created_at AS sort_at
			FROM trackings t
			UNION ALL
			SELECT 'transfer', wt.id, wt.created_at
			FROM warehouse_transfers wt
		) src ON src.kind = c.kind AND src.source_id = c.source_id
		LEFT JOIN paid p ON p.kind = c.kind AND p.source_id = c.source_id AND p.receiver_id = c.receiver_id
		WHERE GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0) > 0.004
		   OR GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0) > 0.004
		ORDER BY src.sort_at ASC, c.source_id ASC`,
		receiverID,
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindReceiverCrossSettle,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]unpaidCashSource, 0)
	for rows.Next() {
		var item unpaidCashSource
		if err := rows.Scan(&item.Kind, &item.SourceID, &item.ZayavkaID, &item.RemainingUSD, &item.RemainingCNY); err != nil {
			return nil, err
		}
		item.RemainingUSD = roundMoney(item.RemainingUSD)
		item.RemainingCNY = roundMoney(item.RemainingCNY)
		out = append(out, item)
	}
	return out, rows.Err()
}

// applyReceiverAdvanceToUnpaidTx: oldindan avval manfiy balansni yopadi (leftoverAdvance),
// keyin qolgan pulni to'lanmagan tracking/transferlarga FIFO yechadi.
func (r *Repo) applyReceiverAdvanceToUnpaidTx(
	ctx context.Context, tx *sql.Tx, receiverID, parentAdvanceInID int64,
	usdCnyRate float64, comment string, createdBy int64,
) ([]int64, error) {
	if receiverID <= 0 || parentAdvanceInID <= 0 {
		return nil, nil
	}
	availUSD, availCNY, err := r.receiverAdvanceBalanceTx(ctx, tx, receiverID)
	if err != nil {
		return nil, err
	}
	if availUSD <= 0.004 && availCNY <= 0.004 {
		return nil, nil
	}
	unpaid, err := r.listReceiverUnpaidSourcesTx(ctx, tx, receiverID)
	if err != nil {
		return nil, err
	}
	allocsUSD, _ := allocateAdvanceToUnpaid(availUSD, unpaid, false)
	allocsCNY, _ := allocateAdvanceToUnpaid(availCNY, unpaid, true)
	allocs := make([]advanceApplyAllocation, 0, len(allocsUSD)+len(allocsCNY))
	allocs = append(allocs, allocsUSD...)
	allocs = append(allocs, allocsCNY...)
	if len(allocs) == 0 {
		return nil, nil
	}
	ids := make([]int64, 0, len(allocs))
	for _, a := range allocs {
		req := models.CreateCashMovementRequest{
			Kind:       models.CashKindReceiverAdvanceApply,
			ReceiverID: receiverID,
			ZayavkaID:  a.ZayavkaID,
			Comment:    comment,
		}
		if a.Kind == "transfer" {
			req.WarehouseTransferID = a.SourceID
		} else {
			req.TrackingID = a.SourceID
		}
		inCNY := a.AmountCNY > 0.004
		if inCNY {
			req.Currency = CurrencyCNY
		} else {
			req.Currency = CurrencyUSD
		}
		ledgerAmt := a.AmountUSD
		if inCNY {
			ledgerAmt = a.AmountCNY
		}
		id, err := r.createReceiverAdvanceApplyTx(
			ctx, tx, req, a.AmountUSD, usdCnyRate, a.AmountCNY, createdBy, parentAdvanceInID, ledgerAmt,
		)
		if err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, nil
}

func (r *Repo) trackingAgentRemainingTx(ctx context.Context, tx *sql.Tx, trackingID int64) (usd, cny float64, err error) {
	err = tx.QueryRowContext(ctx,
		`SELECT round((COALESCE(e.charged_usd, 0) - COALESCE(p.paid_usd, 0))::numeric, 2)::float8,
		        round((COALESCE(e.charged_cny, 0) - COALESCE(p.paid_cny, 0))::numeric, 2)::float8
		 FROM (SELECT 1) dummy
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS charged_usd, SUM(amount_cny) AS charged_cny
			FROM agent_ledger_entries
			WHERE entry_type = 'tracking_charge' AND voided_at IS NULL AND tracking_id = $1
			GROUP BY tracking_id
		 ) e ON true
		 LEFT JOIN (
			SELECT tracking_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM agent_ledger_entries
			WHERE voided_at IS NULL AND tracking_id = $1
			  AND entry_type = $2 AND direction = $3
			GROUP BY tracking_id
		 ) p ON true`,
		trackingID,
		models.AgentLedgerEntryTypeAgentPayment,
		models.AgentLedgerDirectionMinus,
	).Scan(&usd, &cny)
	if err != nil {
		return 0, 0, err
	}
	return roundMoney(usd), roundMoney(cny), nil
}

func (r *Repo) transferAgentRemainingTx(ctx context.Context, tx *sql.Tx, transferID int64) (usd, cny float64, err error) {
	err = tx.QueryRowContext(ctx,
		`SELECT round((COALESCE(e.charged_usd, 0) - COALESCE(p.paid_usd, 0))::numeric, 2)::float8,
		        round((COALESCE(e.charged_cny, 0) - COALESCE(p.paid_cny, 0))::numeric, 2)::float8
		 FROM (SELECT 1) dummy
		 LEFT JOIN (
			SELECT warehouse_transfer_id, SUM(amount_usd) AS charged_usd, SUM(amount_cny) AS charged_cny
			FROM agent_ledger_entries
			WHERE entry_type = 'transfer_charge' AND voided_at IS NULL AND warehouse_transfer_id = $1
			GROUP BY warehouse_transfer_id
		 ) e ON true
		 LEFT JOIN (
			SELECT warehouse_transfer_id, SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM agent_ledger_entries
			WHERE voided_at IS NULL AND warehouse_transfer_id = $1
			  AND entry_type = $2 AND direction = $3
			GROUP BY warehouse_transfer_id
		 ) p ON true`,
		transferID,
		models.AgentLedgerEntryTypeAgentPayment,
		models.AgentLedgerDirectionMinus,
	).Scan(&usd, &cny)
	if err != nil {
		return 0, 0, err
	}
	return roundMoney(usd), roundMoney(cny), nil
}
