package store

import (
	"context"
	"database/sql"
	"fmt"
	"strings"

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

// leftoverAdvance: oldindan avval manfiy balans (qarz) uchun yechiladi, qolgani float.
func leftoverAdvance(advance, trackingIn float64) float64 {
	v := roundMoney(advance - trackingIn)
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

// exclusiveCurrencyAmounts puts amount on CNY or USD, never both.
func exclusiveCurrencyAmounts(inCNY bool, amount float64) (usd, cny float64) {
	amount = roundMoney(amount)
	if inCNY {
		return 0, amount
	}
	return amount, 0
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

func normalizeSettleSide(side string) string {
	switch strings.ToLower(strings.TrimSpace(side)) {
	case models.CashSettleSideAgent:
		return models.CashSettleSideAgent
	case models.CashSettleSideWarehouse:
		return models.CashSettleSideWarehouse
	default:
		return ""
	}
}

func settleSideAllowsAgent(side string) bool {
	s := normalizeSettleSide(side)
	return s == "" || s == models.CashSettleSideAgent
}

func settleSideAllowsWarehouse(side string) bool {
	s := normalizeSettleSide(side)
	return s == "" || s == models.CashSettleSideWarehouse
}

// splitSourceShare: cargo ulushini header ombor/agent nisbati bo‘yicha ajratadi.
func splitSourceShare(cargo, ombor, agent float64, side string) float64 {
	cargo, ombor, agent = roundMoney(cargo), roundMoney(ombor), roundMoney(agent)
	total := roundMoney(ombor + agent)
	switch normalizeSettleSide(side) {
	case models.CashSettleSideAgent:
		if total <= 0.004 {
			return 0
		}
		return roundMoney(cargo * agent / total)
	case models.CashSettleSideWarehouse:
		if total <= 0.004 {
			return 0
		}
		return roundMoney(cargo * ombor / total)
	default:
		return cargo
	}
}

func applyPayableSideAmounts(
	cargoUSD, cargoCNY, omborUSD, omborCNY, agentUSD, agentCNY float64,
	cashPaidUSD, cashPaidCNY, agentPaidUSD, agentPaidCNY, warehousePaidUSD, warehousePaidCNY float64,
	side string,
) (chargedUSD, paidUSD, chargedCNY, paidCNY float64) {
	chargedUSD = splitSourceShare(cargoUSD, omborUSD, agentUSD, side)
	chargedCNY = splitSourceShare(cargoCNY, omborCNY, agentCNY, side)
	switch normalizeSettleSide(side) {
	case models.CashSettleSideAgent:
		return chargedUSD, roundMoney(agentPaidUSD), chargedCNY, roundMoney(agentPaidCNY)
	case models.CashSettleSideWarehouse:
		return chargedUSD, roundMoney(warehousePaidUSD), chargedCNY, roundMoney(warehousePaidCNY)
	default:
		return chargedUSD, roundMoney(cashPaidUSD), chargedCNY, roundMoney(cashPaidCNY)
	}
}

func (r *Repo) listAllPayableClients(ctx context.Context) (map[string][]models.CashPayableClient, error) {
	return r.listPayableClients(ctx, "")
}

func (r *Repo) listPayableClients(ctx context.Context, side string) (map[string][]models.CashPayableClient, error) {
	side = normalizeSettleSide(side)
	query := `
		WITH cargo AS (
			SELECT 'tracking'::text AS kind, tci.tracking_id AS source_id,
			       rz.receiver_id, COALESCE(recv.name, '') AS receiver_name,
			       SUM(COALESCE(tci.amount_usd, 0)) AS cargo_usd,
			       SUM(COALESCE(tci.amount_cny, 0)) AS cargo_cny,
			       MAX(COALESCE(t.amount_usd, 0)) AS ombor_usd,
			       MAX(COALESCE(t.amount_cny, 0)) AS ombor_cny,
			       MAX(COALESCE(t.agent_amount_usd, 0) + COALESCE(t.extra_costs_usd, 0)) AS agent_usd,
			       MAX(COALESCE(t.agent_amount_cny, 0) + COALESCE(t.extra_costs_cny, 0)) AS agent_cny
			FROM tracking_cargo_items tci
			JOIN trackings t ON t.id = tci.tracking_id
			JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			JOIN zayavkas rz ON rz.id = c.zayavka_id
			LEFT JOIN receivers recv ON recv.id = rz.receiver_id
			WHERE rz.receiver_id IS NOT NULL
			GROUP BY tci.tracking_id, rz.receiver_id, recv.name
			UNION ALL
			SELECT 'transfer', tl.transfer_id, rz.receiver_id, COALESCE(recv.name, ''),
			       SUM(COALESCE(tl.amount_usd, 0)), SUM(COALESCE(tl.amount_cny, 0)),
			       MAX(COALESCE(wt.amount_usd, 0)), MAX(COALESCE(wt.amount_cny, 0)),
			       MAX(COALESCE(wt.agent_amount_usd, 0) + COALESCE(wt.extra_costs_usd, 0)),
			       MAX(COALESCE(wt.agent_amount_cny, 0) + COALESCE(wt.extra_costs_cny, 0))
			FROM warehouse_transfer_lines tl
			JOIN warehouse_transfers wt ON wt.id = tl.transfer_id
			JOIN zayavkas rz ON rz.id = tl.zayavka_id
			LEFT JOIN receivers recv ON recv.id = rz.receiver_id
			WHERE rz.receiver_id IS NOT NULL
			GROUP BY tl.transfer_id, rz.receiver_id, recv.name
		),
		cash_paid AS (
			SELECT 'tracking'::text AS kind, tracking_id AS source_id, receiver_id,
			       SUM(amount_usd) AS paid_usd, SUM(amount_cny) AS paid_cny
			FROM cash_movements
			WHERE voided_at IS NULL
			  AND tracking_id IS NOT NULL AND receiver_id IS NOT NULL
			  AND kind IN ($1, $2, $3)
			GROUP BY tracking_id, receiver_id
			UNION ALL
			SELECT 'transfer', warehouse_transfer_id, receiver_id,
			       SUM(amount_usd), SUM(amount_cny)
			FROM cash_movements
			WHERE voided_at IS NULL
			  AND warehouse_transfer_id IS NOT NULL AND receiver_id IS NOT NULL
			  AND kind IN ($1, $2, $3)
			GROUP BY warehouse_transfer_id, receiver_id
		),
		agent_paid AS (
			SELECT 'tracking'::text AS kind, m.tracking_id AS source_id, m.receiver_id,
			       SUM(COALESCE(ale.amount_usd, 0)) AS paid_usd,
			       SUM(COALESCE(ale.amount_cny, 0)) AS paid_cny
			FROM cash_movements m
			JOIN agent_ledger_entries ale ON ale.id = m.agent_ledger_entry_id
			WHERE m.voided_at IS NULL AND ale.voided_at IS NULL
			  AND m.tracking_id IS NOT NULL AND m.receiver_id IS NOT NULL
			  AND m.kind IN ($1, $2, $3)
			GROUP BY m.tracking_id, m.receiver_id
			UNION ALL
			SELECT 'transfer', m.warehouse_transfer_id, m.receiver_id,
			       SUM(COALESCE(ale.amount_usd, 0)), SUM(COALESCE(ale.amount_cny, 0))
			FROM cash_movements m
			JOIN agent_ledger_entries ale ON ale.id = m.agent_ledger_entry_id
			WHERE m.voided_at IS NULL AND ale.voided_at IS NULL
			  AND m.warehouse_transfer_id IS NOT NULL AND m.receiver_id IS NOT NULL
			  AND m.kind IN ($1, $2, $3)
			GROUP BY m.warehouse_transfer_id, m.receiver_id
		),
		warehouse_paid AS (
			SELECT 'tracking'::text AS kind, m.tracking_id AS source_id, m.receiver_id,
			       SUM(COALESCE(wle.amount_usd, 0)) AS paid_usd,
			       SUM(COALESCE(wle.amount_cny, 0)) AS paid_cny
			FROM cash_movements m
			JOIN warehouse_ledger_entries wle ON wle.id = m.warehouse_ledger_entry_id
			WHERE m.voided_at IS NULL AND wle.voided_at IS NULL
			  AND m.tracking_id IS NOT NULL AND m.receiver_id IS NOT NULL
			  AND m.kind IN ($1, $2, $3)
			GROUP BY m.tracking_id, m.receiver_id
			UNION ALL
			SELECT 'transfer', m.warehouse_transfer_id, m.receiver_id,
			       SUM(COALESCE(wle.amount_usd, 0)), SUM(COALESCE(wle.amount_cny, 0))
			FROM cash_movements m
			JOIN warehouse_ledger_entries wle ON wle.id = m.warehouse_ledger_entry_id
			WHERE m.voided_at IS NULL AND wle.voided_at IS NULL
			  AND m.warehouse_transfer_id IS NOT NULL AND m.receiver_id IS NOT NULL
			  AND m.kind IN ($1, $2, $3)
			GROUP BY m.warehouse_transfer_id, m.receiver_id
		)
		SELECT c.kind, c.source_id, c.receiver_id, c.receiver_name,
		       c.cargo_usd, c.cargo_cny, c.ombor_usd, c.ombor_cny, c.agent_usd, c.agent_cny,
		       COALESCE(cp.paid_usd, 0), COALESCE(cp.paid_cny, 0),
		       COALESCE(ap.paid_usd, 0), COALESCE(ap.paid_cny, 0),
		       COALESCE(wp.paid_usd, 0), COALESCE(wp.paid_cny, 0)
		FROM cargo c
		LEFT JOIN cash_paid cp ON cp.kind = c.kind AND cp.source_id = c.source_id AND cp.receiver_id = c.receiver_id
		LEFT JOIN agent_paid ap ON ap.kind = c.kind AND ap.source_id = c.source_id AND ap.receiver_id = c.receiver_id
		LEFT JOIN warehouse_paid wp ON wp.kind = c.kind AND wp.source_id = c.source_id AND wp.receiver_id = c.receiver_id
		ORDER BY c.kind, c.source_id, c.receiver_name, c.receiver_id`
	rows, err := r.store.db.QueryContext(
		ctx, query,
		models.CashKindReceiverTrackingIn, models.CashKindReceiverAdvanceApply, models.CashKindReceiverCrossSettle,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make(map[string][]models.CashPayableClient)
	for rows.Next() {
		var (
			kind                                   string
			sourceID                               int64
			client                                 models.CashPayableClient
			cargoUSD, cargoCNY, omborUSD, omborCNY float64
			agentUSD, agentCNY                     float64
			cashPaidUSD, cashPaidCNY               float64
			agentPaidUSD, agentPaidCNY             float64
			warehousePaidUSD, warehousePaidCNY     float64
		)
		if err := rows.Scan(
			&kind, &sourceID, &client.ReceiverID, &client.ReceiverName,
			&cargoUSD, &cargoCNY, &omborUSD, &omborCNY, &agentUSD, &agentCNY,
			&cashPaidUSD, &cashPaidCNY, &agentPaidUSD, &agentPaidCNY,
			&warehousePaidUSD, &warehousePaidCNY,
		); err != nil {
			return nil, err
		}
		client.ChargedUSD, client.PaidUSD, client.ChargedCNY, client.PaidCNY = applyPayableSideAmounts(
			cargoUSD, cargoCNY, omborUSD, omborCNY, agentUSD, agentCNY,
			cashPaidUSD, cashPaidCNY, agentPaidUSD, agentPaidCNY, warehousePaidUSD, warehousePaidCNY,
			side,
		)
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
			  AND kind IN ($1, $2, $4)
			GROUP BY receiver_id, tracking_id
			UNION ALL
			SELECT receiver_id, warehouse_transfer_id, 'transfer',
			       SUM(amount_usd), SUM(amount_cny)
			FROM cash_movements
			WHERE voided_at IS NULL AND warehouse_transfer_id IS NOT NULL AND receiver_id IS NOT NULL
			  AND kind IN ($1, $2, $4)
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
			WHERE voided_at IS NULL AND receiver_id IS NOT NULL AND kind IN ($1, $4)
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
		models.CashKindReceiverCrossSettle,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	parties := make([]models.CashReceiverParty, 0)
	for rows.Next() {
		var (
			p                            models.CashReceiverParty
			trackingInUSD, trackingInCNY float64
		)
		if err := rows.Scan(
			&p.ID, &p.Name, &p.AdvanceUSD, &p.AdvanceCNY, &p.UnpaidUSD, &p.UnpaidCNY,
			&trackingInUSD, &trackingInCNY,
		); err != nil {
			return nil, err
		}
		rawUSD, rawCNY := roundMoney(p.AdvanceUSD), roundMoney(p.AdvanceCNY)
		p.UnpaidUSD, p.UnpaidCNY = roundMoney(p.UnpaidUSD), roundMoney(p.UnpaidCNY)
		trackingInUSD, trackingInCNY = roundMoney(trackingInUSD), roundMoney(trackingInCNY)
		p.BalanceUSD, p.BalanceCNY = receiverNetBalance(rawUSD, rawCNY, trackingInUSD, trackingInCNY)
		p.AdvanceUSD = leftoverAdvance(rawUSD, trackingInUSD)
		p.AdvanceCNY = leftoverAdvance(rawCNY, trackingInCNY)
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
	ctx context.Context, tx *sql.Tx, trackingID, receiverID int64, side string,
) (usd, cny float64, err error) {
	var (
		cargoUSD, cargoCNY, omborUSD, omborCNY, agentUSD, agentCNY float64
		cashPaidUSD, cashPaidCNY, agentPaidUSD, agentPaidCNY       float64
		warehousePaidUSD, warehousePaidCNY                         float64
	)
	err = tx.QueryRowContext(ctx,
		`SELECT
			COALESCE((
				SELECT SUM(COALESCE(tci.amount_usd, 0))
				FROM tracking_cargo_items tci
				JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
				JOIN zayavkas rz ON rz.id = c.zayavka_id
				WHERE tci.tracking_id = $1 AND rz.receiver_id = $2
			), 0),
			COALESCE((
				SELECT SUM(COALESCE(tci.amount_cny, 0))
				FROM tracking_cargo_items tci
				JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
				JOIN zayavkas rz ON rz.id = c.zayavka_id
				WHERE tci.tracking_id = $1 AND rz.receiver_id = $2
			), 0),
			COALESCE((SELECT COALESCE(amount_usd, 0) FROM trackings WHERE id = $1), 0),
			COALESCE((SELECT COALESCE(amount_cny, 0) FROM trackings WHERE id = $1), 0),
			COALESCE((SELECT COALESCE(agent_amount_usd, 0) + COALESCE(extra_costs_usd, 0) FROM trackings WHERE id = $1), 0),
			COALESCE((SELECT COALESCE(agent_amount_cny, 0) + COALESCE(extra_costs_cny, 0) FROM trackings WHERE id = $1), 0),
			COALESCE((
				SELECT SUM(amount_usd) FROM cash_movements
				WHERE voided_at IS NULL AND tracking_id = $1 AND receiver_id = $2 AND kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(amount_cny) FROM cash_movements
				WHERE voided_at IS NULL AND tracking_id = $1 AND receiver_id = $2 AND kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(ale.amount_usd)
				FROM cash_movements m
				JOIN agent_ledger_entries ale ON ale.id = m.agent_ledger_entry_id
				WHERE m.voided_at IS NULL AND ale.voided_at IS NULL
				  AND m.tracking_id = $1 AND m.receiver_id = $2 AND m.kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(ale.amount_cny)
				FROM cash_movements m
				JOIN agent_ledger_entries ale ON ale.id = m.agent_ledger_entry_id
				WHERE m.voided_at IS NULL AND ale.voided_at IS NULL
				  AND m.tracking_id = $1 AND m.receiver_id = $2 AND m.kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(wle.amount_usd)
				FROM cash_movements m
				JOIN warehouse_ledger_entries wle ON wle.id = m.warehouse_ledger_entry_id
				WHERE m.voided_at IS NULL AND wle.voided_at IS NULL
				  AND m.tracking_id = $1 AND m.receiver_id = $2 AND m.kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(wle.amount_cny)
				FROM cash_movements m
				JOIN warehouse_ledger_entries wle ON wle.id = m.warehouse_ledger_entry_id
				WHERE m.voided_at IS NULL AND wle.voided_at IS NULL
				  AND m.tracking_id = $1 AND m.receiver_id = $2 AND m.kind IN ($3, $4, $5)
			), 0)`,
		trackingID, receiverID,
		models.CashKindReceiverTrackingIn, models.CashKindReceiverAdvanceApply, models.CashKindReceiverCrossSettle,
	).Scan(
		&cargoUSD, &cargoCNY, &omborUSD, &omborCNY, &agentUSD, &agentCNY,
		&cashPaidUSD, &cashPaidCNY, &agentPaidUSD, &agentPaidCNY, &warehousePaidUSD, &warehousePaidCNY,
	)
	if err != nil {
		return 0, 0, err
	}
	chargedUSD, paidUSD, chargedCNY, paidCNY := applyPayableSideAmounts(
		cargoUSD, cargoCNY, omborUSD, omborCNY, agentUSD, agentCNY,
		cashPaidUSD, cashPaidCNY, agentPaidUSD, agentPaidCNY, warehousePaidUSD, warehousePaidCNY,
		side,
	)
	return receiverOwed(chargedUSD, paidUSD), receiverOwed(chargedCNY, paidCNY), nil
}

func (r *Repo) receiverOwedOnTransferTx(
	ctx context.Context, tx *sql.Tx, transferID, receiverID int64, side string,
) (usd, cny float64, err error) {
	var (
		cargoUSD, cargoCNY, omborUSD, omborCNY, agentUSD, agentCNY float64
		cashPaidUSD, cashPaidCNY, agentPaidUSD, agentPaidCNY       float64
		warehousePaidUSD, warehousePaidCNY                         float64
	)
	err = tx.QueryRowContext(ctx,
		`SELECT
			COALESCE((
				SELECT SUM(COALESCE(tl.amount_usd, 0))
				FROM warehouse_transfer_lines tl
				JOIN zayavkas rz ON rz.id = tl.zayavka_id
				WHERE tl.transfer_id = $1 AND rz.receiver_id = $2
			), 0),
			COALESCE((
				SELECT SUM(COALESCE(tl.amount_cny, 0))
				FROM warehouse_transfer_lines tl
				JOIN zayavkas rz ON rz.id = tl.zayavka_id
				WHERE tl.transfer_id = $1 AND rz.receiver_id = $2
			), 0),
			COALESCE((SELECT COALESCE(amount_usd, 0) FROM warehouse_transfers WHERE id = $1), 0),
			COALESCE((SELECT COALESCE(amount_cny, 0) FROM warehouse_transfers WHERE id = $1), 0),
			COALESCE((SELECT COALESCE(agent_amount_usd, 0) + COALESCE(extra_costs_usd, 0) FROM warehouse_transfers WHERE id = $1), 0),
			COALESCE((SELECT COALESCE(agent_amount_cny, 0) + COALESCE(extra_costs_cny, 0) FROM warehouse_transfers WHERE id = $1), 0),
			COALESCE((
				SELECT SUM(amount_usd) FROM cash_movements
				WHERE voided_at IS NULL AND warehouse_transfer_id = $1 AND receiver_id = $2 AND kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(amount_cny) FROM cash_movements
				WHERE voided_at IS NULL AND warehouse_transfer_id = $1 AND receiver_id = $2 AND kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(ale.amount_usd)
				FROM cash_movements m
				JOIN agent_ledger_entries ale ON ale.id = m.agent_ledger_entry_id
				WHERE m.voided_at IS NULL AND ale.voided_at IS NULL
				  AND m.warehouse_transfer_id = $1 AND m.receiver_id = $2 AND m.kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(ale.amount_cny)
				FROM cash_movements m
				JOIN agent_ledger_entries ale ON ale.id = m.agent_ledger_entry_id
				WHERE m.voided_at IS NULL AND ale.voided_at IS NULL
				  AND m.warehouse_transfer_id = $1 AND m.receiver_id = $2 AND m.kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(wle.amount_usd)
				FROM cash_movements m
				JOIN warehouse_ledger_entries wle ON wle.id = m.warehouse_ledger_entry_id
				WHERE m.voided_at IS NULL AND wle.voided_at IS NULL
				  AND m.warehouse_transfer_id = $1 AND m.receiver_id = $2 AND m.kind IN ($3, $4, $5)
			), 0),
			COALESCE((
				SELECT SUM(wle.amount_cny)
				FROM cash_movements m
				JOIN warehouse_ledger_entries wle ON wle.id = m.warehouse_ledger_entry_id
				WHERE m.voided_at IS NULL AND wle.voided_at IS NULL
				  AND m.warehouse_transfer_id = $1 AND m.receiver_id = $2 AND m.kind IN ($3, $4, $5)
			), 0)`,
		transferID, receiverID,
		models.CashKindReceiverTrackingIn, models.CashKindReceiverAdvanceApply, models.CashKindReceiverCrossSettle,
	).Scan(
		&cargoUSD, &cargoCNY, &omborUSD, &omborCNY, &agentUSD, &agentCNY,
		&cashPaidUSD, &cashPaidCNY, &agentPaidUSD, &agentPaidCNY, &warehousePaidUSD, &warehousePaidCNY,
	)
	if err != nil {
		return 0, 0, err
	}
	chargedUSD, paidUSD, chargedCNY, paidCNY := applyPayableSideAmounts(
		cargoUSD, cargoCNY, omborUSD, omborCNY, agentUSD, agentCNY,
		cashPaidUSD, cashPaidCNY, agentPaidUSD, agentPaidCNY, warehousePaidUSD, warehousePaidCNY,
		side,
	)
	return receiverOwed(chargedUSD, paidUSD), receiverOwed(chargedCNY, paidCNY), nil
}

func settlementKindFilter() []string {
	return []string{
		models.CashKindReceiverTrackingIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindReceiverCrossSettle,
		models.CashKindAgentPaymentOut,
		models.CashKindAgentAdvanceApply,
		models.CashKindWarehousePaymentOut,
	}
}

func (r *Repo) sourceHasActiveSettlement(ctx context.Context, trackingID, transferID int64) (bool, error) {
	kinds := settlementKindFilter()
	var exists bool
	err := r.store.db.QueryRowContext(ctx,
		`SELECT EXISTS(
			SELECT 1 FROM cash_movements
			WHERE voided_at IS NULL
			  AND kind IN ($3, $4, $5, $6, $7, $8)
			  AND (
			    ($1::bigint > 0 AND tracking_id = $1)
			    OR ($2::bigint > 0 AND warehouse_transfer_id = $2)
			  )
		)`,
		trackingID, transferID, kinds[0], kinds[1], kinds[2], kinds[3], kinds[4], kinds[5],
	).Scan(&exists)
	return exists, err
}

func (r *Repo) sourceHasActiveSettlementTx(ctx context.Context, tx *sql.Tx, trackingID, transferID int64) (bool, error) {
	kinds := settlementKindFilter()
	var exists bool
	err := tx.QueryRowContext(ctx,
		`SELECT EXISTS(
			SELECT 1 FROM cash_movements
			WHERE voided_at IS NULL
			  AND kind IN ($3, $4, $5, $6, $7, $8)
			  AND (
			    ($1::bigint > 0 AND tracking_id = $1)
			    OR ($2::bigint > 0 AND warehouse_transfer_id = $2)
			  )
		)`,
		trackingID, transferID, kinds[0], kinds[1], kinds[2], kinds[3], kinds[4], kinds[5],
	).Scan(&exists)
	return exists, err
}
