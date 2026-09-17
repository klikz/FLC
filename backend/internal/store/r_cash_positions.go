package store

import (
	"context"
	"database/sql"
	"fmt"

	"logistics-backend/internal/models"
)

func receiverOwed(charged, paid float64) float64 {
	v := roundMoney(charged - paid)
	if v < 0 {
		return 0
	}
	return v
}

func receiverDebt(advance, unpaid float64) float64 {
	v := roundMoney(unpaid - advance)
	if v < 0 {
		return 0
	}
	return v
}

func clampSettle(requested, owed float64) (settle, excess float64) {
	settle = roundMoney(requested)
	owed = roundMoney(owed)
	if owed < settle {
		settle = owed
	}
	if settle < 0 {
		settle = 0
	}
	excess = roundMoney(requested - settle)
	if excess < 0 {
		excess = 0
	}
	return settle, excess
}

func ledgerBudget(settle, agentRemaining float64) float64 {
	if agentRemaining < 0 {
		agentRemaining = 0
	}
	if settle < agentRemaining {
		return roundMoney(settle)
	}
	return roundMoney(agentRemaining)
}

func splitAdvanceThenCash(amount, avail float64) (fromAdvance, fromCash float64) {
	fromAdvance = roundMoney(avail)
	if fromAdvance > amount {
		fromAdvance = amount
	}
	if fromAdvance < 0 {
		fromAdvance = 0
	}
	fromCash = roundMoney(amount - fromAdvance)
	return fromAdvance, fromCash
}

func splitLedger(fromAdvance, fromCash, budget float64) (ledgerApply, ledgerCash float64) {
	ledgerApply = fromAdvance
	if ledgerApply > budget {
		ledgerApply = budget
	}
	budget = roundMoney(budget - ledgerApply)
	ledgerCash = fromCash
	if ledgerCash > budget {
		ledgerCash = budget
	}
	return roundMoney(ledgerApply), roundMoney(ledgerCash)
}

func payableClientKey(kind string, id int64) string {
	return fmt.Sprintf("%s:%d", kind, id)
}

func (r *Repo) listAllPayableClients(ctx context.Context) (map[string][]models.CashPayableClient, error) {
	query := `
		WITH cargo AS (
			SELECT 'tracking'::text AS kind, tci.tracking_id AS source_id,
			       rz.receiver_id, COALESCE(recv.name, '') AS receiver_name,
			       SUM(COALESCE(tci.amount_usd, 0)) AS charged_usd,
			       SUM(COALESCE(tci.amount_cny, 0)) AS charged_cny
			FROM tracking_cargo_items tci
			JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			JOIN zayavkas rz ON rz.id = c.zayavka_id
			LEFT JOIN receivers recv ON recv.id = rz.receiver_id
			WHERE rz.receiver_id IS NOT NULL
			GROUP BY tci.tracking_id, rz.receiver_id, recv.name
			UNION ALL
			SELECT 'transfer', tl.transfer_id, rz.receiver_id, COALESCE(recv.name, ''),
			       SUM(COALESCE(tl.amount_usd, 0)), SUM(COALESCE(tl.amount_cny, 0))
			FROM warehouse_transfer_lines tl
			JOIN zayavkas rz ON rz.id = tl.zayavka_id
			LEFT JOIN receivers recv ON recv.id = rz.receiver_id
			WHERE rz.receiver_id IS NOT NULL
			GROUP BY tl.transfer_id, rz.receiver_id, recv.name
		),
		paid AS (
			SELECT 'tracking'::text AS kind, tracking_id AS source_id, receiver_id,
			       SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM cash_movements
			WHERE voided_at IS NULL
			  AND tracking_id IS NOT NULL AND receiver_id IS NOT NULL
			  AND kind IN ($1, $2)
			GROUP BY tracking_id, receiver_id
			UNION ALL
			SELECT 'transfer', warehouse_transfer_id, receiver_id,
			       SUM(amount_usd), SUM(amount_cny)
			FROM cash_movements
			WHERE voided_at IS NULL
			  AND warehouse_transfer_id IS NOT NULL AND receiver_id IS NOT NULL
			  AND kind IN ($1, $2)
			GROUP BY warehouse_transfer_id, receiver_id
		)
		SELECT c.kind, c.source_id, c.receiver_id, c.receiver_name,
		       c.charged_usd, COALESCE(p.paid_usd, 0),
		       c.charged_cny, COALESCE(p.paid_cny, 0)
		FROM cargo c
		LEFT JOIN paid p ON p.kind = c.kind AND p.source_id = c.source_id AND p.receiver_id = c.receiver_id
		ORDER BY c.kind, c.source_id, c.receiver_name, c.receiver_id`
	rows, err := r.store.db.QueryContext(
		ctx, query,
		models.CashKindReceiverTrackingIn, models.CashKindReceiverAdvanceApply,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make(map[string][]models.CashPayableClient)
	for rows.Next() {
		var (
			kind     string
			sourceID int64
			client   models.CashPayableClient
		)
		if err := rows.Scan(
			&kind, &sourceID, &client.ReceiverID, &client.ReceiverName,
			&client.ChargedUSD, &client.PaidUSD, &client.ChargedCNY, &client.PaidCNY,
		); err != nil {
			return nil, err
		}
		client.ChargedUSD = roundMoney(client.ChargedUSD)
		client.PaidUSD = roundMoney(client.PaidUSD)
		client.ChargedCNY = roundMoney(client.ChargedCNY)
		client.PaidCNY = roundMoney(client.PaidCNY)
		client.RemainingUSD = receiverOwed(client.ChargedUSD, client.PaidUSD)
		client.RemainingCNY = receiverOwed(client.ChargedCNY, client.PaidCNY)
		key := payableClientKey(kind, sourceID)
		out[key] = append(out[key], client)
	}
	return out, rows.Err()
}

func attachPayableClients(items []models.CashPayableItem, clients map[string][]models.CashPayableClient) {
	for i := range items {
		list := clients[payableClientKey(items[i].Kind, items[i].ID)]
		if list == nil {
			list = make([]models.CashPayableClient, 0)
		}
		items[i].Clients = list
	}
}

func (r *Repo) listReceiverParties(ctx context.Context) ([]models.CashReceiverParty, error) {
	query := `
		WITH cargo AS (
			SELECT rz.receiver_id, tci.tracking_id AS source_id, 'tracking'::text AS kind,
			       SUM(COALESCE(tci.amount_usd, 0)) AS charged_usd,
			       SUM(COALESCE(tci.amount_cny, 0)) AS charged_cny
			FROM tracking_cargo_items tci
			JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			JOIN zayavkas rz ON rz.id = c.zayavka_id
			WHERE rz.receiver_id IS NOT NULL
			GROUP BY rz.receiver_id, tci.tracking_id
			UNION ALL
			SELECT rz.receiver_id, tl.transfer_id, 'transfer',
			       SUM(COALESCE(tl.amount_usd, 0)), SUM(COALESCE(tl.amount_cny, 0))
			FROM warehouse_transfer_lines tl
			JOIN zayavkas rz ON rz.id = tl.zayavka_id
			WHERE rz.receiver_id IS NOT NULL
			GROUP BY rz.receiver_id, tl.transfer_id
		),
		paid AS (
			SELECT receiver_id, tracking_id AS source_id, 'tracking'::text AS kind,
			       SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM cash_movements
			WHERE voided_at IS NULL AND tracking_id IS NOT NULL AND receiver_id IS NOT NULL
			  AND kind IN ($1, $2)
			GROUP BY receiver_id, tracking_id
			UNION ALL
			SELECT receiver_id, warehouse_transfer_id, 'transfer',
			       SUM(amount_usd), SUM(amount_cny)
			FROM cash_movements
			WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL AND receiver_id IS NOT NULL
			  AND kind IN ($1, $2)
			GROUP BY receiver_id, warehouse_transfer_id
		),
		unpaid AS (
			SELECT c.receiver_id,
			       SUM(GREATEST(c.charged_usd - COALESCE(p.paid_usd, 0), 0)) AS unpaid_usd,
			       SUM(GREATEST(c.charged_cny - COALESCE(p.paid_cny, 0), 0)) AS unpaid_cny
			FROM cargo c
			LEFT JOIN paid p ON p.kind = c.kind AND p.source_id = c.source_id AND p.receiver_id = c.receiver_id
			GROUP BY c.receiver_id
		),
		advance AS (
			SELECT receiver_id,
			       COALESCE(SUM(CASE WHEN kind = $3 THEN amount_usd WHEN kind = $2 THEN -amount_usd ELSE 0 END), 0) AS usd,
			       COALESCE(SUM(CASE WHEN kind = $3 THEN amount_cny WHEN kind = $2 THEN -amount_cny ELSE 0 END), 0) AS cny
			FROM cash_movements
			WHERE voided_at IS NULL AND receiver_id IS NOT NULL AND kind IN ($3, $2)
			GROUP BY receiver_id
		),
		tracking_in AS (
			SELECT receiver_id,
			       COALESCE(SUM(amount_usd), 0) AS usd,
			       COALESCE(SUM(amount_cny), 0) AS cny
			FROM cash_movements
			WHERE voided_at IS NULL AND receiver_id IS NOT NULL AND kind = $1
			GROUP BY receiver_id
		)
		SELECT recv.id, recv.name,
		       COALESCE(a.usd, 0), COALESCE(a.cny, 0),
		       COALESCE(u.unpaid_usd, 0), COALESCE(u.unpaid_cny, 0),
		       COALESCE(t.usd, 0), COALESCE(t.cny, 0)
		FROM receivers recv
		LEFT JOIN advance a ON a.receiver_id = recv.id
		LEFT JOIN unpaid u ON u.receiver_id = recv.id
		LEFT JOIN tracking_in t ON t.receiver_id = recv.id
		WHERE recv.deleted_at IS NULL
		ORDER BY recv.name`
	rows, err := r.store.db.QueryContext(
		ctx, query,
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindReceiverAdvanceIn,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	parties := make([]models.CashReceiverParty, 0)
	for rows.Next() {
		var (
			p                          models.CashReceiverParty
			trackingInUSD, trackingInCNY float64
		)
		if err := rows.Scan(
			&p.ID, &p.Name, &p.AdvanceUSD, &p.AdvanceCNY, &p.UnpaidUSD, &p.UnpaidCNY,
			&trackingInUSD, &trackingInCNY,
		); err != nil {
			return nil, err
		}
		p.AdvanceUSD, p.AdvanceCNY = roundMoney(p.AdvanceUSD), roundMoney(p.AdvanceCNY)
		p.UnpaidUSD, p.UnpaidCNY = roundMoney(p.UnpaidUSD), roundMoney(p.UnpaidCNY)
		trackingInUSD, trackingInCNY = roundMoney(trackingInUSD), roundMoney(trackingInCNY)
		p.BalanceUSD, p.BalanceCNY = receiverNetBalance(p.AdvanceUSD, p.AdvanceCNY, trackingInUSD, trackingInCNY)
		p.DebtUSD = receiverDebt(p.AdvanceUSD, p.UnpaidUSD)
		p.DebtCNY = receiverDebt(p.AdvanceCNY, p.UnpaidCNY)
		parties = append(parties, p)
	}
	return parties, rows.Err()
}

func applyReceiverPartyToResponse(resp *models.CashPayableResponse, party models.CashReceiverParty) {
	resp.AdvanceUSD, resp.AdvanceCNY = party.AdvanceUSD, party.AdvanceCNY
	resp.BalanceUSD, resp.BalanceCNY = party.BalanceUSD, party.BalanceCNY
	resp.DebtUSD, resp.DebtCNY = party.DebtUSD, party.DebtCNY
}

func (r *Repo) receiverOwedOnTrackingTx(
	ctx context.Context, tx *sql.Tx, trackingID, receiverID int64,
) (usd, cny float64, err error) {
	var chargedUSD, paidUSD, chargedCNY, paidCNY float64
	err = tx.QueryRowContext(ctx,
		`SELECT COALESCE((
			SELECT SUM(COALESCE(tci.amount_usd, 0))
			FROM tracking_cargo_items tci
			JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			JOIN zayavkas rz ON rz.id = c.zayavka_id
			WHERE tci.tracking_id = $1 AND rz.receiver_id = $2
		), 0),
		COALESCE((
			SELECT SUM(amount_usd)
			FROM cash_movements
			WHERE voided_at IS NULL AND tracking_id = $1 AND receiver_id = $2
			  AND kind IN ($3, $4)
		), 0),
		COALESCE((
			SELECT SUM(COALESCE(tci.amount_cny, 0))
			FROM tracking_cargo_items tci
			JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			JOIN zayavkas rz ON rz.id = c.zayavka_id
			WHERE tci.tracking_id = $1 AND rz.receiver_id = $2
		), 0),
		COALESCE((
			SELECT SUM(amount_cny)
			FROM cash_movements
			WHERE voided_at IS NULL AND tracking_id = $1 AND receiver_id = $2
			  AND kind IN ($3, $4)
		), 0)`,
		trackingID, receiverID,
		models.CashKindReceiverTrackingIn, models.CashKindReceiverAdvanceApply,
	).Scan(&chargedUSD, &paidUSD, &chargedCNY, &paidCNY)
	if err != nil {
		return 0, 0, err
	}
	return receiverOwed(chargedUSD, paidUSD), receiverOwed(chargedCNY, paidCNY), nil
}

func (r *Repo) receiverOwedOnTransferTx(
	ctx context.Context, tx *sql.Tx, transferID, receiverID int64,
) (usd, cny float64, err error) {
	var chargedUSD, paidUSD, chargedCNY, paidCNY float64
	err = tx.QueryRowContext(ctx,
		`SELECT COALESCE((
			SELECT SUM(COALESCE(tl.amount_usd, 0))
			FROM warehouse_transfer_lines tl
			JOIN zayavkas rz ON rz.id = tl.zayavka_id
			WHERE tl.transfer_id = $1 AND rz.receiver_id = $2
		), 0),
		COALESCE((
			SELECT SUM(amount_usd)
			FROM cash_movements
			WHERE voided_at IS NULL AND warehouse_transfer_id = $1 AND receiver_id = $2
			  AND kind IN ($3, $4)
		), 0),
		COALESCE((
			SELECT SUM(COALESCE(tl.amount_cny, 0))
			FROM warehouse_transfer_lines tl
			JOIN zayavkas rz ON rz.id = tl.zayavka_id
			WHERE tl.transfer_id = $1 AND rz.receiver_id = $2
		), 0),
		COALESCE((
			SELECT SUM(amount_cny)
			FROM cash_movements
			WHERE voided_at IS NULL AND warehouse_transfer_id = $1 AND receiver_id = $2
			  AND kind IN ($3, $4)
		), 0)`,
		transferID, receiverID,
		models.CashKindReceiverTrackingIn, models.CashKindReceiverAdvanceApply,
	).Scan(&chargedUSD, &paidUSD, &chargedCNY, &paidCNY)
	if err != nil {
		return 0, 0, err
	}
	return receiverOwed(chargedUSD, paidUSD), receiverOwed(chargedCNY, paidCNY), nil
}

func settlementKindFilter() (string, string, string, string) {
	return models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindAgentPaymentOut,
		models.CashKindAgentAdvanceApply
}

func (r *Repo) sourceHasActiveSettlement(ctx context.Context, trackingID, transferID int64) (bool, error) {
	k1, k2, k3, k4 := settlementKindFilter()
	var exists bool
	err := r.store.db.QueryRowContext(ctx,
		`SELECT EXISTS(
			SELECT 1 FROM cash_movements
			WHERE voided_at IS NULL
			  AND kind IN ($3, $4, $5, $6)
			  AND (
			    ($1::bigint > 0 AND tracking_id = $1)
			    OR ($2::bigint > 0 AND warehouse_transfer_id = $2)
			  )
		)`,
		trackingID, transferID, k1, k2, k3, k4,
	).Scan(&exists)
	return exists, err
}

func (r *Repo) sourceHasActiveSettlementTx(ctx context.Context, tx *sql.Tx, trackingID, transferID int64) (bool, error) {
	k1, k2, k3, k4 := settlementKindFilter()
	var exists bool
	err := tx.QueryRowContext(ctx,
		`SELECT EXISTS(
			SELECT 1 FROM cash_movements
			WHERE voided_at IS NULL
			  AND kind IN ($3, $4, $5, $6)
			  AND (
			    ($1::bigint > 0 AND tracking_id = $1)
			    OR ($2::bigint > 0 AND warehouse_transfer_id = $2)
			  )
		)`,
		trackingID, transferID, k1, k2, k3, k4,
	).Scan(&exists)
	return exists, err
}
