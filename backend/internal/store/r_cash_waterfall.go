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
			`SELECT COALESCE(wt.agent_id, wt.declarant_agent_id, 0), COALESCE(COALESCE((SELECT le.warehouse_id FROM warehouse_ledger_entries le WHERE le.warehouse_transfer_id = wt.id AND le.entry_type = 'warehouse_transfer_charge' AND le.voided_at IS NULL ORDER BY le.id LIMIT 1), wt.from_warehouse_id), 0)
			 FROM warehouse_transfers wt WHERE wt.id = $1`,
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

func (r *Repo) insertReceiverCrossSettleTx(
	ctx context.Context, tx *sql.Tx,
	receiverID, trackingID, transferID, zayavkaID, parentID int64,
	side string, inCNY bool, amount, usdCnyRate float64,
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
		ParentMovementID: parentID, SettleSide: side, Comment: comment, CreatedBy: createdBy,
	})
}

// listSourceReceiverSideOwedTx: manbadagi mijozlar va ularning shu tomondagi qoldig'i (FIFO tartibida).
func (r *Repo) listSourceReceiverSideOwedTx(
	ctx context.Context, tx *sql.Tx, trackingID, transferID int64, side string,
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
			`SELECT rz.receiver_id, MIN(c.zayavka_id)
			 FROM tracking_cargo_items tci
			 JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			 JOIN zayavkas rz ON rz.id = c.zayavka_id
			 WHERE tci.tracking_id = $1 AND rz.receiver_id IS NOT NULL
			 GROUP BY rz.receiver_id
			 ORDER BY MIN(c.zayavka_id), rz.receiver_id`,
			trackingID,
		)
	} else {
		rows, err = tx.QueryContext(ctx,
			`SELECT rz.receiver_id, MIN(tl.zayavka_id)
			 FROM warehouse_transfer_lines tl
			 JOIN zayavkas rz ON rz.id = tl.zayavka_id
			 WHERE tl.transfer_id = $1 AND rz.receiver_id IS NOT NULL
			 GROUP BY rz.receiver_id
			 ORDER BY MIN(tl.zayavka_id), rz.receiver_id`,
			transferID,
		)
	}
	if err != nil {
		return nil, err
	}
	list := make([]unpaidReceiver, 0)
	for rows.Next() {
		var item unpaidReceiver
		if err := rows.Scan(&item.ReceiverID, &item.ZayavkaID); err != nil {
			rows.Close()
			return nil, err
		}
		list = append(list, item)
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return nil, err
	}
	rows.Close()
	out := make([]unpaidReceiver, 0, len(list))
	for _, item := range list {
		usd, cny, err := r.receiverOwedOnSourceTx(ctx, tx, trackingID, transferID, item.ReceiverID, side)
		if err != nil {
			return nil, err
		}
		if usd <= 0.004 && cny <= 0.004 {
			continue
		}
		item.RemainingUSD, item.RemainingCNY = usd, cny
		out = append(out, item)
	}
	return out, nil
}

// applyClientCrossSettleTx: umumiy agent/ombor to'lovini mijozlarga FIFO (tomon ulushi bo'yicha) taqsimlaydi.
func (r *Repo) applyClientCrossSettleTx(
	ctx context.Context, tx *sql.Tx,
	trackingID, transferID, parentID int64,
	side string, inCNY bool, settleAmt, usdCnyRate float64,
	comment string, createdBy int64,
) ([]int64, error) {
	if settleAmt <= 0.004 {
		return nil, nil
	}
	unpaid, err := r.listSourceReceiverSideOwedTx(ctx, tx, trackingID, transferID, side)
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
			side, inCNY, amt, usdCnyRate, comment, createdBy,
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

func siblingLinkPlan(ids []int64, lastIsRoot bool) (root int64, children []int64) {
	if len(ids) < 2 {
		return 0, nil
	}
	if lastIsRoot {
		return ids[len(ids)-1], ids[:len(ids)-1]
	}
	return ids[0], ids[1:]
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
