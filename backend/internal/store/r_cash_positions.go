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
			       MAX(COALESCE(wt.agent_amount_usd, 0) + COALESCE(wt.extra_costs_usd, 0) + COALESCE(wt.declarant_amount_usd, 0)),
			       MAX(COALESCE(wt.agent_amount_cny, 0) + COALESCE(wt.extra_costs_cny, 0) + COALESCE(wt.declarant_amount_cny, 0))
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
			WHERE m.voided_at IS NULL AND ale.voided_at IS NULL AND m.settle_side IS NULL
			  AND m.tracking_id IS NOT NULL AND m.receiver_id IS NOT NULL
			  AND m.kind IN ($1, $2, $3)
			GROUP BY m.tracking_id, m.receiver_id
			UNION ALL
			SELECT 'tracking'::text, m.tracking_id, m.receiver_id,
			       SUM(m.amount_usd), SUM(m.amount_cny)
			FROM cash_movements m
			WHERE m.voided_at IS NULL AND m.kind = $3 AND m.settle_side = 'agent'
			  AND m.tracking_id IS NOT NULL AND m.receiver_id IS NOT NULL
			GROUP BY m.tracking_id, m.receiver_id
			UNION ALL
			SELECT 'transfer', m.warehouse_transfer_id, m.receiver_id,
			       SUM(COALESCE(ale.amount_usd, 0)), SUM(COALESCE(ale.amount_cny, 0))
			FROM cash_movements m
			JOIN agent_ledger_entries ale ON ale.id = m.agent_ledger_entry_id
			WHERE m.voided_at IS NULL AND ale.voided_at IS NULL AND m.settle_side IS NULL
			  AND m.warehouse_transfer_id IS NOT NULL AND m.receiver_id IS NOT NULL
			  AND m.kind IN ($1, $2, $3)
			GROUP BY m.warehouse_transfer_id, m.receiver_id
			UNION ALL
			SELECT 'transfer', m.warehouse_transfer_id, m.receiver_id,
			       SUM(m.amount_usd), SUM(m.amount_cny)
			FROM cash_movements m
			WHERE m.voided_at IS NULL AND m.kind = $3 AND m.settle_side = 'agent'
			  AND m.warehouse_transfer_id IS NOT NULL AND m.receiver_id IS NOT NULL
			GROUP BY m.warehouse_transfer_id, m.receiver_id
		),
		warehouse_paid AS (
			SELECT 'tracking'::text AS kind, m.tracking_id AS source_id, m.receiver_id,
			       SUM(COALESCE(wle.amount_usd, 0)) AS paid_usd,
			       SUM(COALESCE(wle.amount_cny, 0)) AS paid_cny
			FROM cash_movements m
			JOIN warehouse_ledger_entries wle ON wle.id = m.warehouse_ledger_entry_id
			WHERE m.voided_at IS NULL AND wle.voided_at IS NULL AND m.settle_side IS NULL
			  AND m.tracking_id IS NOT NULL AND m.receiver_id IS NOT NULL
			  AND m.kind IN ($1, $2, $3)
			GROUP BY m.tracking_id, m.receiver_id
			UNION ALL
			SELECT 'tracking'::text, m.tracking_id, m.receiver_id,
			       SUM(m.amount_usd), SUM(m.amount_cny)
			FROM cash_movements m
			WHERE m.voided_at IS NULL AND m.kind = $3 AND m.settle_side = 'warehouse'
			  AND m.tracking_id IS NOT NULL AND m.receiver_id IS NOT NULL
			GROUP BY m.tracking_id, m.receiver_id
			UNION ALL
			SELECT 'transfer', m.warehouse_transfer_id, m.receiver_id,
			       SUM(COALESCE(wle.amount_usd, 0)), SUM(COALESCE(wle.amount_cny, 0))
			FROM cash_movements m
			JOIN warehouse_ledger_entries wle ON wle.id = m.warehouse_ledger_entry_id
			WHERE m.voided_at IS NULL AND wle.voided_at IS NULL AND m.settle_side IS NULL
			  AND m.warehouse_transfer_id IS NOT NULL AND m.receiver_id IS NOT NULL
			  AND m.kind IN ($1, $2, $3)
			GROUP BY m.warehouse_transfer_id, m.receiver_id
			UNION ALL
			SELECT 'transfer', m.warehouse_transfer_id, m.receiver_id,
			       SUM(m.amount_usd), SUM(m.amount_cny)
			FROM cash_movements m
			WHERE m.voided_at IS NULL AND m.kind = $3 AND m.settle_side = 'warehouse'
			  AND m.warehouse_transfer_id IS NOT NULL AND m.receiver_id IS NOT NULL
			GROUP BY m.warehouse_transfer_id, m.receiver_id
		)
		SELECT c.kind, c.source_id, c.receiver_id, c.receiver_name,
		       c.cargo_usd, c.cargo_cny, c.ombor_usd, c.ombor_cny, c.agent_usd, c.agent_cny,
		       COALESCE(cp.paid_usd, 0), COALESCE(cp.paid_cny, 0),
		       COALESCE(ap.paid_usd, 0), COALESCE(ap.paid_cny, 0),
		       COALESCE(wp.paid_usd, 0), COALESCE(wp.paid_cny, 0)
		FROM cargo c
		LEFT JOIN cash_paid cp ON cp.kind = c.kind AND cp.source_id = c.source_id AND cp.receiver_id = c.receiver_id
		LEFT JOIN (SELECT kind, source_id, receiver_id, SUM(paid_usd) AS paid_usd, SUM(paid_cny) AS paid_cny FROM agent_paid GROUP BY kind, source_id, receiver_id) ap ON ap.kind = c.kind AND ap.source_id = c.source_id AND ap.receiver_id = c.receiver_id
		LEFT JOIN (SELECT kind, source_id, receiver_id, SUM(paid_usd) AS paid_usd, SUM(paid_cny) AS paid_cny FROM warehouse_paid GROUP BY kind, source_id, receiver_id) wp ON wp.kind = c.kind AND wp.source_id = c.source_id AND wp.receiver_id = c.receiver_id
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

// receiverMoneyLane: bitta valyutadagi mijoz pul harakatlari yig'indisi.
type receiverMoneyLane struct {
	AdvanceIn       float64 // receiver_advance_in
	AdvanceApply    float64 // receiver_advance_apply (eski)
	CrossSettle     float64 // receiver_cross_settle — mijoz nomidan agent/omborga to'langan (agent avansidan yopilgani kirmaydi)
	TrackingIn      float64 // receiver_tracking_in (eski: kirim + o'sha zahoti sarf)
	UnpaidAgent     float64
	UnpaidWarehouse float64
}

type receiverPosition struct {
	Deposited, Spent, Net, Advance, Debt, Unpaid, Final float64
}

// computeReceiverPosition: oldindan to'lov avval sarflanadi, yetmasa — qarz.
// Eski tracking_in kirim va sarf sifatida ikkala tomonda sanaladi, net'ga ta'siri nol.
func computeReceiverPosition(l receiverMoneyLane) receiverPosition {
	p := receiverPosition{
		Deposited: roundMoney(l.AdvanceIn + l.TrackingIn),
		Spent:     roundMoney(l.AdvanceApply + l.CrossSettle + l.TrackingIn),
		Unpaid:    roundMoney(l.UnpaidAgent + l.UnpaidWarehouse),
	}
	p.Net = roundMoney(p.Deposited - p.Spent)
	if p.Net > 0 {
		p.Advance = p.Net
	} else {
		p.Debt = roundMoney(-p.Net)
	}
	p.Final = roundMoney(p.Net - p.Unpaid)
	return p
}

func (r *Repo) listReceiverParties(ctx context.Context) ([]models.CashReceiverParty, error) {
	// Agent avansidan yopilgan pozitsiya mijoz balansiga ta'sir qilmaydi (pul agent avansidan yechilgan).
	rows, err := r.store.db.QueryContext(ctx, `
		SELECT recv.id, recv.name,
		       COALESCE(SUM(CASE WHEN m.kind = $1 THEN m.amount_usd END), 0),
		       COALESCE(SUM(CASE WHEN m.kind = $1 THEN m.amount_cny END), 0),
		       COALESCE(SUM(CASE WHEN m.kind = $2 THEN m.amount_usd END), 0),
		       COALESCE(SUM(CASE WHEN m.kind = $2 THEN m.amount_cny END), 0),
		       COALESCE(SUM(CASE WHEN m.kind = $3 AND COALESCE(pm.kind, '') <> $5 THEN m.amount_usd END), 0),
		       COALESCE(SUM(CASE WHEN m.kind = $3 AND COALESCE(pm.kind, '') <> $5 THEN m.amount_cny END), 0),
		       COALESCE(SUM(CASE WHEN m.kind = $4 THEN m.amount_usd END), 0),
		       COALESCE(SUM(CASE WHEN m.kind = $4 THEN m.amount_cny END), 0)
		FROM receivers recv
		LEFT JOIN cash_movements m
		       ON m.receiver_id = recv.id AND m.voided_at IS NULL AND m.kind IN ($1, $2, $3, $4)
		LEFT JOIN cash_movements pm ON pm.id = m.parent_movement_id
		WHERE recv.deleted_at IS NULL
		GROUP BY recv.id, recv.name
		ORDER BY recv.name`,
		models.CashKindReceiverAdvanceIn,
		models.CashKindReceiverAdvanceApply,
		models.CashKindReceiverCrossSettle,
		models.CashKindReceiverTrackingIn,
		models.CashKindAgentAdvanceApply,
	)
	if err != nil {
		return nil, err
	}
	type partyRow struct {
		id       int64
		name     string
		usd, cny receiverMoneyLane
	}
	list := make([]partyRow, 0)
	for rows.Next() {
		var p partyRow
		if err := rows.Scan(
			&p.id, &p.name,
			&p.usd.AdvanceIn, &p.cny.AdvanceIn,
			&p.usd.AdvanceApply, &p.cny.AdvanceApply,
			&p.usd.CrossSettle, &p.cny.CrossSettle,
			&p.usd.TrackingIn, &p.cny.TrackingIn,
		); err != nil {
			rows.Close()
			return nil, err
		}
		list = append(list, p)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// To'lanmagan: mijoz ulushidan agent va omborga hali to'lanmagani (pozitsiyalar jadvali bilan bir manba).
	agentClients, err := r.listPayableClients(ctx, models.CashSettleSideAgent)
	if err != nil {
		return nil, err
	}
	warehouseClients, err := r.listPayableClients(ctx, models.CashSettleSideWarehouse)
	if err != nil {
		return nil, err
	}
	type sideUnpaid struct{ agentUSD, agentCNY, whUSD, whCNY float64 }
	unpaid := make(map[int64]*sideUnpaid)
	get := func(id int64) *sideUnpaid {
		if unpaid[id] == nil {
			unpaid[id] = &sideUnpaid{}
		}
		return unpaid[id]
	}
	for _, clients := range agentClients {
		for _, c := range clients {
			u := get(c.ReceiverID)
			u.agentUSD += c.RemainingUSD
			u.agentCNY += c.RemainingCNY
		}
	}
	for _, clients := range warehouseClients {
		for _, c := range clients {
			u := get(c.ReceiverID)
			u.whUSD += c.RemainingUSD
			u.whCNY += c.RemainingCNY
		}
	}

	parties := make([]models.CashReceiverParty, 0, len(list))
	for _, row := range list {
		if u := unpaid[row.id]; u != nil {
			row.usd.UnpaidAgent, row.usd.UnpaidWarehouse = u.agentUSD, u.whUSD
			row.cny.UnpaidAgent, row.cny.UnpaidWarehouse = u.agentCNY, u.whCNY
		}
		usd := computeReceiverPosition(row.usd)
		cny := computeReceiverPosition(row.cny)
		parties = append(parties, models.CashReceiverParty{
			ID: row.id, Name: row.name,
			DepositedUSD: usd.Deposited, DepositedCNY: cny.Deposited,
			SpentUSD: usd.Spent, SpentCNY: cny.Spent,
			BalanceUSD: usd.Net, BalanceCNY: cny.Net,
			AdvanceUSD: usd.Advance, AdvanceCNY: cny.Advance,
			DebtUSD: usd.Debt, DebtCNY: cny.Debt,
			UnpaidUSD: usd.Unpaid, UnpaidCNY: cny.Unpaid,
			UnpaidAgentUSD: roundMoney(row.usd.UnpaidAgent), UnpaidAgentCNY: roundMoney(row.cny.UnpaidAgent),
			UnpaidWarehouseUSD: roundMoney(row.usd.UnpaidWarehouse), UnpaidWarehouseCNY: roundMoney(row.cny.UnpaidWarehouse),
			FinalUSD: usd.Final, FinalCNY: cny.Final,
		})
	}
	return parties, nil
}

func applyReceiverPartyToResponse(resp *models.CashPayableResponse, party models.CashReceiverParty) {
	resp.AdvanceUSD, resp.AdvanceCNY = party.AdvanceUSD, party.AdvanceCNY
	resp.BalanceUSD, resp.BalanceCNY = party.BalanceUSD, party.BalanceCNY
	resp.DebtUSD, resp.DebtCNY = party.DebtUSD, party.DebtCNY
	resp.DepositedUSD, resp.DepositedCNY = party.DepositedUSD, party.DepositedCNY
	resp.SpentUSD, resp.SpentCNY = party.SpentUSD, party.SpentCNY
	resp.UnpaidAgentUSD, resp.UnpaidAgentCNY = party.UnpaidAgentUSD, party.UnpaidAgentCNY
	resp.UnpaidWarehouseUSD, resp.UnpaidWarehouseCNY = party.UnpaidWarehouseUSD, party.UnpaidWarehouseCNY
	resp.FinalUSD, resp.FinalCNY = party.FinalUSD, party.FinalCNY
}

// receiverSourceOwedSQL: bitta mijozning tracking/transferdagi charge va to'lovlari.
// $1 = source id, $2 = receiver id, $3..$5 = receiverPaidKinds (tracking_in, advance_apply, cross_settle).
// Tomonlar bo'yicha to'lov: eski yozuvlar ledger join orqali (settle_side NULL),
// yangi cross_settle yozuvlari esa settle_side bo'yicha o'z summasi bilan.
func receiverSourceOwedSQL(transfer bool) string {
	cargo := `SELECT SUM(COALESCE(tci.%[1]s, 0))
				FROM tracking_cargo_items tci
				JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
				JOIN zayavkas rz ON rz.id = c.zayavka_id
				WHERE tci.tracking_id = $1 AND rz.receiver_id = $2`
	header := "trackings"
	sourceCol := "tracking_id"
	declarantUSD, declarantCNY := "", ""
	if transfer {
		cargo = `SELECT SUM(COALESCE(tl.%[1]s, 0))
				FROM warehouse_transfer_lines tl
				JOIN zayavkas rz ON rz.id = tl.zayavka_id
				WHERE tl.transfer_id = $1 AND rz.receiver_id = $2`
		header = "warehouse_transfers"
		sourceCol = "warehouse_transfer_id"
		declarantUSD = " + COALESCE(declarant_amount_usd, 0)"
		declarantCNY = " + COALESCE(declarant_amount_cny, 0)"
	}
	sidePaid := func(col, ledger, side string) string {
		return fmt.Sprintf(`COALESCE((
				SELECT SUM(l.%[1]s)
				FROM cash_movements m
				JOIN %[2]s l ON l.id = m.%[3]s
				WHERE m.voided_at IS NULL AND l.voided_at IS NULL AND m.settle_side IS NULL
				  AND m.%[4]s = $1 AND m.receiver_id = $2 AND m.kind IN ($3, $4, $5)
			), 0) + COALESCE((
				SELECT SUM(m.%[1]s) FROM cash_movements m
				WHERE m.voided_at IS NULL AND m.%[4]s = $1 AND m.receiver_id = $2
				  AND m.kind = $5 AND m.settle_side = '%[5]s'
			), 0)`, col, ledger, ledgerFK(ledger), sourceCol, side)
	}
	cashPaid := func(col string) string {
		return fmt.Sprintf(`COALESCE((
				SELECT SUM(%[1]s) FROM cash_movements
				WHERE voided_at IS NULL AND %[2]s = $1 AND receiver_id = $2 AND kind IN ($3, $4, $5)
			), 0)`, col, sourceCol)
	}
	return fmt.Sprintf(`SELECT
			COALESCE((%[1]s), 0),
			COALESCE((%[2]s), 0),
			COALESCE((SELECT COALESCE(amount_usd, 0) FROM %[3]s WHERE id = $1), 0),
			COALESCE((SELECT COALESCE(amount_cny, 0) FROM %[3]s WHERE id = $1), 0),
			COALESCE((SELECT COALESCE(agent_amount_usd, 0) + COALESCE(extra_costs_usd, 0)%[10]s FROM %[3]s WHERE id = $1), 0),
			COALESCE((SELECT COALESCE(agent_amount_cny, 0) + COALESCE(extra_costs_cny, 0)%[11]s FROM %[3]s WHERE id = $1), 0),
			%[4]s,
			%[5]s,
			%[6]s,
			%[7]s,
			%[8]s,
			%[9]s`,
		fmt.Sprintf(cargo, "amount_usd"), fmt.Sprintf(cargo, "amount_cny"), header,
		cashPaid("amount_usd"), cashPaid("amount_cny"),
		sidePaid("amount_usd", "agent_ledger_entries", models.CashSettleSideAgent),
		sidePaid("amount_cny", "agent_ledger_entries", models.CashSettleSideAgent),
		sidePaid("amount_usd", "warehouse_ledger_entries", models.CashSettleSideWarehouse),
		sidePaid("amount_cny", "warehouse_ledger_entries", models.CashSettleSideWarehouse),
		declarantUSD, declarantCNY,
	)
}

func ledgerFK(ledgerTable string) string {
	if ledgerTable == "warehouse_ledger_entries" {
		return "warehouse_ledger_entry_id"
	}
	return "agent_ledger_entry_id"
}

func (r *Repo) receiverOwedOnSourceTx(
	ctx context.Context, tx *sql.Tx, trackingID, transferID, receiverID int64, side string,
) (usd, cny float64, err error) {
	if !hasExclusiveCashSource(trackingID, transferID) {
		return 0, 0, ErrInvalidCashMovement
	}
	sourceID, transfer := trackingID, false
	if transferID > 0 {
		sourceID, transfer = transferID, true
	}
	var (
		cargoUSD, cargoCNY, omborUSD, omborCNY, agentUSD, agentCNY float64
		cashPaidUSD, cashPaidCNY, agentPaidUSD, agentPaidCNY       float64
		warehousePaidUSD, warehousePaidCNY                         float64
	)
	err = tx.QueryRowContext(ctx, receiverSourceOwedSQL(transfer),
		sourceID, receiverID,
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

func (r *Repo) receiverOwedOnTrackingTx(
	ctx context.Context, tx *sql.Tx, trackingID, receiverID int64, side string,
) (usd, cny float64, err error) {
	return r.receiverOwedOnSourceTx(ctx, tx, trackingID, 0, receiverID, side)
}

func (r *Repo) receiverOwedOnTransferTx(
	ctx context.Context, tx *sql.Tx, transferID, receiverID int64, side string,
) (usd, cny float64, err error) {
	return r.receiverOwedOnSourceTx(ctx, tx, 0, transferID, receiverID, side)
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
			  AND NOT (kind = 'receiver_cross_settle' AND parent_movement_id IS NULL)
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
			  AND NOT (kind = 'receiver_cross_settle' AND parent_movement_id IS NULL)
			  AND (
			    ($1::bigint > 0 AND tracking_id = $1)
			    OR ($2::bigint > 0 AND warehouse_transfer_id = $2)
			  )
		)`,
		trackingID, transferID, kinds[0], kinds[1], kinds[2], kinds[3], kinds[4], kinds[5],
	).Scan(&exists)
	return exists, err
}
