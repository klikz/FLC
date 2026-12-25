//go:build integration

package store

import (
	"context"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"sync"
	"testing"

	_ "github.com/jackc/pgx/v5/stdlib"

	"logistics-backend/internal/migrations"
	"logistics-backend/internal/models"
)

type payFixture struct {
	repo        *Repo
	db          *sql.DB
	trackingID  int64
	agentID     int64
	warehouseID int64
	r1, r2      int64
}

// setupPayFixture: tracking — ombor 100$, agent 100$; ikki mijoz, har biri 100$ yuk
// (agent ulushi 50, ombor ulushi 50).
func setupPayFixture(t *testing.T) payFixture {
	t.Helper()
	dsn := os.Getenv("FLC_TEST_DATABASE_DSN")
	if dsn == "" {
		t.Skip("FLC_TEST_DATABASE_DSN is not set")
	}
	db, err := sql.Open("pgx", dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	ctx := context.Background()
	if _, err := db.ExecContext(ctx, `DROP SCHEMA public CASCADE; CREATE SCHEMA public`); err != nil {
		t.Fatalf("reset schema: %v", err)
	}
	if err := migrations.Run(ctx, db, filepath.Join("..", "..", "migrations")); err != nil {
		t.Fatalf("migrations: %v", err)
	}
	f := payFixture{repo: New(db).Repo(), db: db}
	q := func(query string, args ...any) int64 {
		t.Helper()
		var id int64
		if err := db.QueryRowContext(ctx, query, args...).Scan(&id); err != nil {
			t.Fatalf("%s: %v", query, err)
		}
		return id
	}
	unitID := q(`INSERT INTO measurement_units (name, short_name) VALUES ('dona', 'd') RETURNING id`)
	f.agentID = q(`INSERT INTO agents (name, agent_type) VALUES ('Agent A', 'tracking') RETURNING id`)
	f.warehouseID = q(`INSERT INTO warehouses (name) VALUES ('Ombor W') RETURNING id`)
	f.r1 = q(`INSERT INTO receivers (name) VALUES ('Mijoz 1') RETURNING id`)
	f.r2 = q(`INSERT INTO receivers (name) VALUES ('Mijoz 2') RETURNING id`)
	f.trackingID = q(`INSERT INTO trackings (loading_date, car_number, agent_id, warehouse_id, amount_usd, agent_amount_usd)
		VALUES (CURRENT_DATE, '01A001AA', $1, $2, 100, 100) RETURNING id`, f.agentID, f.warehouseID)
	for _, receiverID := range []int64{f.r1, f.r2} {
		zayavkaID := q(`INSERT INTO zayavkas (receiver_id) VALUES ($1) RETURNING id`, receiverID)
		cargoID := q(`INSERT INTO zayavka_cargo_items (zayavka_id, name, measurement_unit_id, quantity)
			VALUES ($1, 'yuk', $2, 1) RETURNING id`, zayavkaID, unitID)
		q(`INSERT INTO tracking_cargo_items (tracking_id, cargo_item_id, shipped_quantity, amount_usd)
			VALUES ($1, $2, 1, 100) RETURNING tracking_id`, f.trackingID, cargoID)
	}
	q(`INSERT INTO agent_ledger_entries (agent_id, entry_type, direction, currency, amount_usd, amount_cny, tracking_id)
		VALUES ($1, 'tracking_charge', 'plus', 'USD', 100, 0, $2) RETURNING id`, f.agentID, f.trackingID)
	q(`INSERT INTO warehouse_ledger_entries (warehouse_id, entry_type, direction, currency, amount_usd, tracking_id)
		VALUES ($1, 'warehouse_tracking_charge', 'plus', 'USD', 100, $2) RETURNING id`, f.warehouseID, f.trackingID)
	return f
}

func (f payFixture) remaining(t *testing.T) (agentUSD, warehouseUSD float64) {
	t.Helper()
	ctx := context.Background()
	tx, err := f.db.BeginTx(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	agentUSD, _, err = f.repo.trackingAgentRemainingTx(ctx, tx, f.trackingID)
	if err != nil {
		t.Fatal(err)
	}
	warehouseUSD, _, err = f.repo.trackingWarehouseRemainingTx(ctx, tx, f.trackingID)
	if err != nil {
		t.Fatal(err)
	}
	return agentUSD, warehouseUSD
}

func (f payFixture) owed(t *testing.T, receiverID int64, side string) float64 {
	t.Helper()
	ctx := context.Background()
	tx, err := f.db.BeginTx(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	usd, _, err := f.repo.receiverOwedOnTrackingTx(ctx, tx, f.trackingID, receiverID, side)
	if err != nil {
		t.Fatal(err)
	}
	return usd
}

func (f payFixture) balance(t *testing.T, receiverID int64) float64 {
	t.Helper()
	parties, err := f.repo.listReceiverParties(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range parties {
		if p.ID == receiverID {
			return p.BalanceUSD
		}
	}
	t.Fatalf("receiver %d not found", receiverID)
	return 0
}

func (f payFixture) party(t *testing.T, receiverID int64) models.CashReceiverParty {
	t.Helper()
	parties, err := f.repo.listReceiverParties(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range parties {
		if p.ID == receiverID {
			return p
		}
	}
	t.Fatalf("receiver %d not found", receiverID)
	return models.CashReceiverParty{}
}

func (f payFixture) debt(t *testing.T, receiverID int64) float64 {
	t.Helper()
	parties, err := f.repo.listReceiverParties(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range parties {
		if p.ID == receiverID {
			return p.DebtUSD
		}
	}
	t.Fatalf("receiver %d not found", receiverID)
	return 0
}

func (f payFixture) movementCount(t *testing.T) int {
	t.Helper()
	var n int
	if err := f.db.QueryRow(`SELECT COUNT(*) FROM cash_movements WHERE voided_at IS NULL`).Scan(&n); err != nil {
		t.Fatal(err)
	}
	return n
}

func TestReceiverPayIntegration(t *testing.T) {
	f := setupPayFixture(t)
	ctx := context.Background()

	// 1. Mijoz 1 sahifasidan agentga 30$ — faqat agent va faqat Mijoz 1.
	if _, err := f.repo.PayForReceiver(ctx, models.ReceiverPayRequest{
		ReceiverID: f.r1, TrackingID: f.trackingID, AgentUSD: 30,
	}, 0); err != nil {
		t.Fatalf("pay agent: %v", err)
	}
	if a, w := f.remaining(t); a != 70 || w != 100 {
		t.Fatalf("remaining agent=%v warehouse=%v, want 70/100", a, w)
	}
	if got := f.owed(t, f.r1, models.CashSettleSideAgent); got != 20 {
		t.Fatalf("r1 agent owed=%v want 20", got)
	}
	if got := f.owed(t, f.r1, models.CashSettleSideWarehouse); got != 50 {
		t.Fatalf("r1 warehouse owed=%v want 50", got)
	}
	if got := f.owed(t, f.r2, models.CashSettleSideAgent); got != 50 {
		t.Fatalf("r2 agent owed=%v want 50 (untouched)", got)
	}
	if got := f.balance(t, f.r1); got != -30 {
		t.Fatalf("r1 balance=%v want -30", got)
	}
	if got := f.balance(t, f.r2); got != 0 {
		t.Fatalf("r2 balance=%v want 0", got)
	}
	// Oldindan 0 → 30 to'liq qarzga o'tadi; to'lanmagan ulush 20 (agent) + 50 (ombor).
	if got := f.debt(t, f.r1); got != 30 {
		t.Fatalf("r1 debt=%v want 30", got)
	}
	if p := f.party(t, f.r1); p.UnpaidAgentUSD != 20 || p.UnpaidWarehouseUSD != 50 || p.FinalUSD != -100 {
		t.Fatalf("r1 party=%+v", p)
	}

	// 2. Mijoz ulushidan oshsa — xato, hech narsa yozilmaydi.
	before := f.movementCount(t)
	_, err := f.repo.PayForReceiver(ctx, models.ReceiverPayRequest{
		ReceiverID: f.r1, TrackingID: f.trackingID, AgentUSD: 25, WarehouseUSD: 10,
	}, 0)
	if !errors.Is(err, ErrCashAmountExceedsRemaining) {
		t.Fatalf("want exceeds error, got %v", err)
	}
	if after := f.movementCount(t); after != before {
		t.Fatalf("movements written on error: %d -> %d", before, after)
	}

	// 3. Mijoz 2 oldindan 200$ beradi (kirim, ledgerga tegmaydi). Mijoz 1 nomidan to'lov uni yemaydi.
	if _, err := f.repo.CreateCashMovement(ctx, models.CreateCashMovementRequest{
		Kind: models.CashKindReceiverAdvanceIn, ReceiverID: f.r2, TrackingID: f.trackingID, AmountUSD: 200,
	}, 0); !errors.Is(err, ErrInvalidCashMovement) {
		t.Fatalf("kirim linked to tracking must be rejected, got %v", err)
	}
	if _, err := f.repo.CreateCashMovement(ctx, models.CreateCashMovementRequest{
		Kind: models.CashKindReceiverAdvanceIn, ReceiverID: f.r2, AmountUSD: 200,
	}, 0); err != nil {
		t.Fatalf("r2 kirim: %v", err)
	}
	if a, w := f.remaining(t); a != 70 || w != 100 {
		t.Fatalf("kirim touched ledgers: agent=%v warehouse=%v", a, w)
	}
	if got := f.balance(t, f.r2); got != 200 {
		t.Fatalf("r2 balance=%v want 200", got)
	}
	if p := f.party(t, f.r2); p.AdvanceUSD != 200 || p.DebtUSD != 0 || p.FinalUSD != 100 {
		t.Fatalf("r2 party=%+v (want advance 200, unpaid 100, final 100)", p)
	}
	res, err := f.repo.PayForReceiver(ctx, models.ReceiverPayRequest{
		ReceiverID: f.r1, TrackingID: f.trackingID, AgentUSD: 20, WarehouseUSD: 50, IdempotencyKey: "k-1",
	}, 0)
	if err != nil {
		t.Fatalf("pay both: %v", err)
	}
	if got := f.balance(t, f.r2); got != 200 {
		t.Fatalf("r2 balance after r1 pay=%v want 200", got)
	}
	if got := f.balance(t, f.r1); got != -100 {
		t.Fatalf("r1 balance=%v want -100", got)
	}

	// 4. Idempotency: shu kalit bilan qayta yuborish yangi yozuv yaratmaydi.
	before = f.movementCount(t)
	again, err := f.repo.PayForReceiver(ctx, models.ReceiverPayRequest{
		ReceiverID: f.r1, TrackingID: f.trackingID, AgentUSD: 20, WarehouseUSD: 50, IdempotencyKey: "k-1",
	}, 0)
	if err != nil {
		t.Fatalf("idempotent retry: %v", err)
	}
	if f.movementCount(t) != before || again.Movements[0].ID != res.Movements[0].ID {
		t.Fatalf("idempotent retry created rows or different root")
	}

	// 5. Void root — agent+ombor qismlari va cross_settle birga bekor bo'ladi.
	if _, err := f.repo.VoidCashMovement(ctx, res.Movements[0].ID, 0); err != nil {
		t.Fatalf("void: %v", err)
	}
	if a, w := f.remaining(t); a != 70 || w != 100 {
		t.Fatalf("after void agent=%v warehouse=%v want 70/100", a, w)
	}
	if got := f.balance(t, f.r1); got != -30 {
		t.Fatalf("r1 balance after void=%v want -30", got)
	}

	// 6. Parallel: ikki so'rov Mijoz 2 agent ulushini (50) to'liq to'laydi — faqat bittasi o'tadi.
	var wg sync.WaitGroup
	errs := make([]error, 2)
	for i := range errs {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			_, errs[i] = f.repo.PayForReceiver(ctx, models.ReceiverPayRequest{
				ReceiverID: f.r2, TrackingID: f.trackingID, AgentUSD: 50,
			}, 0)
		}(i)
	}
	wg.Wait()
	ok, exceeded := 0, 0
	for _, e := range errs {
		switch {
		case e == nil:
			ok++
		case errors.Is(e, ErrCashAmountExceedsRemaining):
			exceeded++
		default:
			t.Fatalf("unexpected parallel error: %v", e)
		}
	}
	if ok != 1 || exceeded != 1 {
		t.Fatalf("parallel ok=%d exceeded=%d", ok, exceeded)
	}
	if a, _ := f.remaining(t); a != 20 {
		t.Fatalf("agent remaining=%v want 20", a)
	}

	// 7. Umumiy agent to'lovi: qoldiqdan oshsa xato, aks holda FIFO agent ulushi bo'yicha (Mijoz 1: 20).
	if _, err := f.repo.CreateCashMovement(ctx, models.CreateCashMovementRequest{
		Kind: models.CashKindAgentPaymentOut, AgentID: f.agentID, TrackingID: f.trackingID, AmountUSD: 25,
	}, 0); !errors.Is(err, ErrCashAmountExceedsRemaining) {
		t.Fatalf("general overpay: want exceeds, got %v", err)
	}
	if _, err := f.repo.CreateCashMovement(ctx, models.CreateCashMovementRequest{
		Kind: models.CashKindAgentPaymentOut, AgentID: f.agentID, TrackingID: f.trackingID, AmountUSD: 20,
	}, 0); err != nil {
		t.Fatalf("general pay: %v", err)
	}
	if a, w := f.remaining(t); a != 0 || w != 100 {
		t.Fatalf("after general pay agent=%v warehouse=%v want 0/100", a, w)
	}
	if got := f.owed(t, f.r1, models.CashSettleSideAgent); got != 0 {
		t.Fatalf("r1 agent owed=%v want 0", got)
	}
	if got := f.balance(t, f.r1); got != -50 {
		t.Fatalf("r1 balance=%v want -50", got)
	}

	// 8. Eski receiver_tracking_in yozuvi balansga ta'sir qilmaydi (kirim + sarf).
	r2Before := f.balance(t, f.r2)
	if _, err := f.db.ExecContext(ctx,
		`INSERT INTO cash_movements (kind, direction, currency, amount_usd, usd_cny_rate, amount_cny, receiver_id, tracking_id)
		 VALUES ('receiver_tracking_in', 'in', 'USD', 10, 0, 0, $1, $2)`, f.r2, f.trackingID,
	); err != nil {
		t.Fatal(err)
	}
	if got := f.balance(t, f.r2); got != r2Before {
		t.Fatalf("legacy tracking_in changed r2 balance: %v -> %v", r2Before, got)
	}

	// 9. Kassa: chiqimga ombor to'lovlari ham kiradi.
	summary, err := f.repo.buildAdvanceSummary(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if summary.TotalInUSD != 210 || summary.TotalOutUSD != 100 {
		t.Fatalf("kassa in=%v out=%v want 210/100", summary.TotalInUSD, summary.TotalOutUSD)
	}
}

func (f payFixture) advance(t *testing.T) (usd, cny float64) {
	t.Helper()
	usd, cny, err := agentAdvanceBalance(context.Background(), f.db, f.agentID)
	if err != nil {
		t.Fatal(err)
	}
	return usd, cny
}

func TestAgentAdvanceGrantAndPay(t *testing.T) {
	f := setupPayFixture(t)
	ctx := context.Background()

	grant, err := f.repo.CreateCashMovement(ctx, models.CreateCashMovementRequest{
		Kind: models.CashKindAgentAdvanceGrant, AgentID: f.agentID, AmountUSD: 60,
	}, 0)
	if err != nil {
		t.Fatalf("grant: %v", err)
	}
	if usd, _ := f.advance(t); usd != 60 {
		t.Fatalf("advance after grant = %v", usd)
	}
	agentBefore, _ := f.remaining(t)

	payReq := models.CreateCashMovementRequest{
		Kind: models.CashKindAgentAdvanceApply, AgentID: f.agentID, ReceiverID: f.r2,
		TrackingID: f.trackingID, AmountUSD: 40, IdempotencyKey: "advance-pay-1",
	}
	paid, err := f.repo.CreateCashMovement(ctx, payReq, 0)
	if err != nil {
		t.Fatalf("pay: %v", err)
	}
	if usd, _ := f.advance(t); usd != 20 {
		t.Fatalf("advance after pay = %v", usd)
	}
	if agent, _ := f.remaining(t); agent != agentBefore-40 {
		t.Fatalf("agent remaining = %v, was %v", agent, agentBefore)
	}
	if owed := f.owed(t, f.r2, models.CashSettleSideAgent); owed != 10 {
		t.Fatalf("r2 owed = %v", owed)
	}
	if owed := f.owed(t, f.r1, models.CashSettleSideAgent); owed != 50 {
		t.Fatalf("r1 owed = %v", owed)
	}

	// Avansdan to'lov mijoz balansiga tegmaydi, faqat pozitsiyani yopadi.
	if p := f.party(t, f.r2); p.BalanceUSD != 0 || p.DebtUSD != 0 || p.SpentUSD != 0 || p.UnpaidAgentUSD != 10 {
		t.Fatalf("r2 party after advance pay = %+v", p)
	}

	// Takroriy so'rov ikkinchi marta yechmaydi.
	if _, err := f.repo.CreateCashMovement(ctx, payReq, 0); err != nil {
		t.Fatalf("retry: %v", err)
	}
	if usd, _ := f.advance(t); usd != 20 {
		t.Fatalf("advance after retry = %v", usd)
	}

	// Tranzaksiyada mijoz nomi va avans belgisi ko'rinadi.
	if len(paid.Movements) != 2 {
		t.Fatalf("movements = %d", len(paid.Movements))
	}
	if root := paid.Movements[0]; root.Kind != models.CashKindAgentAdvanceApply || root.SettledReceivers != "Mijoz 2" {
		t.Fatalf("root = %+v", root)
	}
	if child := paid.Movements[1]; child.Kind != models.CashKindReceiverCrossSettle ||
		child.ParentKind != models.CashKindAgentAdvanceApply || child.ReceiverID != f.r2 {
		t.Fatalf("child = %+v", child)
	}

	// Kassa faqat avans berilganda kamayadi.
	summary, err := f.repo.CashMovementSummary(ctx, CashMovementFilter{})
	if err != nil {
		t.Fatal(err)
	}
	if summary.TotalOutUSD != 60 || summary.AgentAdvanceTotalUSD != 20 {
		t.Fatalf("summary out=%v advance=%v", summary.TotalOutUSD, summary.AgentAdvanceTotalUSD)
	}

	// Agent hisobotida avans qoldig'i ko'rinadi; sana filtri unga ta'sir qilmaydi.
	report, err := f.repo.AgentLedgerReport(ctx, AgentLedgerFilter{AgentID: f.agentID, To: "2000-01-01"})
	if err != nil {
		t.Fatal(err)
	}
	if report.Summary.AdvanceUSD != 20 || report.Summary.BalanceUSD != 0 {
		t.Fatalf("report summary = %+v", report.Summary)
	}
	report, err = f.repo.AgentLedgerReport(ctx, AgentLedgerFilter{AgentID: f.agentID + 1000})
	if err != nil {
		t.Fatal(err)
	}
	if report.Summary.AdvanceUSD != 0 {
		t.Fatalf("other agent advance = %v", report.Summary.AdvanceUSD)
	}

	// Mijoz nomidan to'lov esa mijoz balansidan yechiladi, agent avansiga tegmaydi.
	if _, err := f.repo.PayForReceiver(ctx, models.ReceiverPayRequest{
		ReceiverID: f.r1, TrackingID: f.trackingID, AgentUSD: 5,
	}, 0); err != nil {
		t.Fatalf("receiver pay: %v", err)
	}
	if p := f.party(t, f.r1); p.BalanceUSD != -5 || p.DebtUSD != 5 {
		t.Fatalf("r1 party after receiver pay = %+v", p)
	}
	if usd, _ := f.advance(t); usd != 20 {
		t.Fatalf("advance after receiver pay = %v", usd)
	}

	// Qoldiqdan katta to'lov rad etiladi.
	_, err = f.repo.CreateCashMovement(ctx, models.CreateCashMovementRequest{
		Kind: models.CashKindAgentAdvanceApply, AgentID: f.agentID, ReceiverID: f.r1,
		TrackingID: f.trackingID, AmountUSD: 30,
	}, 0)
	var exceeds *CashAmountExceedsError
	if !errors.As(err, &exceeds) || exceeds.Side != models.CashLimitSideAgentAdvance {
		t.Fatalf("over advance: %v", err)
	}

	// Ishlatilgan avansni bekor qilib bo'lmaydi; to'lov bekor qilinsa, bo'ladi.
	if _, err := f.repo.VoidCashMovement(ctx, grant.Movements[0].ID, 0); !errors.Is(err, ErrAgentAdvanceInUse) {
		t.Fatalf("void used grant: %v", err)
	}
	if _, err := f.repo.VoidCashMovement(ctx, paid.Movements[0].ID, 0); err != nil {
		t.Fatalf("void pay: %v", err)
	}
	if usd, _ := f.advance(t); usd != 60 {
		t.Fatalf("advance after void = %v", usd)
	}
	if _, err := f.repo.VoidCashMovement(ctx, grant.Movements[0].ID, 0); err != nil {
		t.Fatalf("void grant: %v", err)
	}
	if usd, _ := f.advance(t); usd != 0 {
		t.Fatalf("advance after grant void = %v", usd)
	}
}

// Avans hech qachon manfiy bo'lmaydi: parallel so'rovlarda ham, aniq nolgacha to'lashda ham.
func TestAgentAdvanceNeverNegative(t *testing.T) {
	f := setupPayFixture(t)
	ctx := context.Background()
	if _, err := f.repo.CreateCashMovement(ctx, models.CreateCashMovementRequest{
		Kind: models.CashKindAgentAdvanceGrant, AgentID: f.agentID, AmountUSD: 30,
	}, 0); err != nil {
		t.Fatalf("grant: %v", err)
	}
	payReq := func(receiverID int64, amount float64) models.CreateCashMovementRequest {
		return models.CreateCashMovementRequest{
			Kind: models.CashKindAgentAdvanceApply, AgentID: f.agentID, ReceiverID: receiverID,
			TrackingID: f.trackingID, AmountUSD: amount,
		}
	}

	var wg sync.WaitGroup
	errs := make([]error, 2)
	for i, receiverID := range []int64{f.r1, f.r2} {
		wg.Add(1)
		go func(i int, receiverID int64) {
			defer wg.Done()
			_, errs[i] = f.repo.CreateCashMovement(ctx, payReq(receiverID, 20), 0)
		}(i, receiverID)
	}
	wg.Wait()
	failed := 0
	for _, err := range errs {
		var exceeds *CashAmountExceedsError
		if errors.As(err, &exceeds) && exceeds.Side == models.CashLimitSideAgentAdvance {
			failed++
		} else if err != nil {
			t.Fatalf("parallel pay: %v", err)
		}
	}
	if failed != 1 {
		t.Fatalf("exactly one parallel pay must fail, got %d", failed)
	}
	if usd, _ := f.advance(t); usd != 10 {
		t.Fatalf("advance after parallel = %v", usd)
	}

	before := f.movementCount(t)
	if _, err := f.repo.CreateCashMovement(ctx, payReq(f.r2, 10.01), 0); !errors.Is(err, ErrCashAmountExceedsRemaining) {
		t.Fatalf("over advance: %v", err)
	}
	if after := f.movementCount(t); after != before {
		t.Fatalf("movements written on shortage: %d -> %d", before, after)
	}

	receiverID := f.r1
	if errs[0] != nil {
		receiverID = f.r2
	}
	if _, err := f.repo.CreateCashMovement(ctx, payReq(receiverID, 10), 0); err != nil {
		t.Fatalf("pay to zero: %v", err)
	}
	if usd, _ := f.advance(t); usd != 0 {
		t.Fatalf("advance after exact pay = %v", usd)
	}
	if _, err := f.repo.CreateCashMovement(ctx, payReq(receiverID, 0.01), 0); !errors.Is(err, ErrCashAmountExceedsRemaining) {
		t.Fatalf("pay from empty advance: %v", err)
	}
}
