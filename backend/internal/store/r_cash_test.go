package store

import (
	"testing"

	"logistics-backend/internal/models"
)

func TestSummarizeCashMovements(t *testing.T) {
	t.Parallel()

	summary := summarizeCashMovements([]models.CashMovement{
		{Kind: models.CashKindReceiverTrackingIn, Direction: models.CashMovementDirectionIn, AmountUSD: 100, AmountCNY: 720},
		{Kind: models.CashKindAgentPaymentOut, Direction: models.CashMovementDirectionOut, AmountUSD: 40, AmountCNY: 288},
		{Kind: models.CashKindReceiverAdvanceApply, Direction: models.CashMovementDirectionOut, AmountUSD: 10, AmountCNY: 72},
		{Kind: models.CashKindReceiverCrossSettle, Direction: models.CashMovementDirectionOut, AmountUSD: 25, AmountCNY: 180},
		{Kind: models.CashKindReceiverTrackingIn, AmountUSD: 10, AmountCNY: 72, IsVoided: true},
	})

	if summary.TotalInUSD != 100 || summary.TotalOutUSD != 40 {
		t.Fatalf("unexpected totals usd: in=%v out=%v", summary.TotalInUSD, summary.TotalOutUSD)
	}
	if summary.BalanceUSD != 60 {
		t.Fatalf("unexpected balance usd: %v", summary.BalanceUSD)
	}
}

func TestResolveCashKindMutual(t *testing.T) {
	t.Parallel()

	kind, err := resolveCashKind(models.CreateCashMovementRequest{Kind: models.CashKindReceiverTrackingIn})
	if err != nil || kind != models.CashKindReceiverTrackingIn {
		t.Fatalf("tracking in: %v %q", err, kind)
	}
	kind, err = resolveCashKind(models.CreateCashMovementRequest{Kind: models.CashKindAgentAdvanceGrant})
	if err == nil {
		t.Fatalf("agent advance grant should be rejected, got %q", kind)
	}
	kind, err = resolveCashKind(models.CreateCashMovementRequest{Kind: models.CashKindReceiverCrossSettle})
	if err == nil {
		t.Fatalf("cross settle should be rejected, got %q", kind)
	}
	kind, err = resolveCashKind(models.CreateCashMovementRequest{
		Direction: models.CashMovementDirectionIn, WarehouseTransferID: 20,
	})
	if err != nil || kind != models.CashKindReceiverTrackingIn {
		t.Fatalf("direction+transfer: %v %q", err, kind)
	}
}

func TestSharedPaidKinds(t *testing.T) {
	t.Parallel()
	kinds := sharedPaidKinds()
	want := map[string]bool{
		models.CashKindReceiverTrackingIn:   true,
		models.CashKindReceiverAdvanceApply: true,
		models.CashKindReceiverCrossSettle:  true,
		models.CashKindAgentPaymentOut:      true,
		models.CashKindAgentAdvanceApply:    true,
		models.CashKindWarehousePaymentOut:  true,
	}
	if len(kinds) != len(want) {
		t.Fatalf("len=%d want %d", len(kinds), len(want))
	}
	for _, k := range kinds {
		if !want[k] {
			t.Fatalf("unexpected kind %q", k)
		}
	}
}

func TestReceiverPaidKinds(t *testing.T) {
	t.Parallel()
	kinds := receiverPaidKinds()
	want := map[string]bool{
		models.CashKindReceiverTrackingIn:   true,
		models.CashKindReceiverAdvanceApply: true,
		models.CashKindReceiverCrossSettle:  true,
	}
	if len(kinds) != len(want) {
		t.Fatalf("len=%d want %d", len(kinds), len(want))
	}
	for _, k := range kinds {
		if !want[k] {
			t.Fatalf("unexpected kind %q", k)
		}
	}
	if cashKindAffectsCashIn(models.CashKindReceiverCrossSettle) {
		t.Fatal("cross settle must not increase kassa in")
	}
	if cashKindAffectsCashOut(models.CashKindReceiverCrossSettle) {
		t.Fatal("cross settle must not increase kassa out")
	}
}

func TestCashRegisterFromReceiverAdvances(t *testing.T) {
	t.Parallel()
	usd, cny := cashRegisterFromReceiverAdvances([]models.PartyAdvanceBalance{
		{BalanceUSD: 100, BalanceCNY: 720},
		{BalanceUSD: 40, BalanceCNY: 288},
		{BalanceUSD: -5, BalanceCNY: -36}, // boshqa mijoz minusiga aralashmasin
	})
	if usd != 140 || cny != 1008 {
		t.Fatalf("kassa=%v/%v want 140/1008", usd, cny)
	}
}

func TestReceiverOwedDebtAndSettleClamp(t *testing.T) {
	t.Parallel()
	if got := receiverOwed(500, 200); got != 300 {
		t.Fatalf("owed=%v", got)
	}
	if got := receiverOwed(200, 250); got != 0 {
		t.Fatalf("overpay owed=%v", got)
	}
	if got := receiverDebt(100, 250); got != 150 {
		t.Fatalf("debt=%v", got)
	}
	if got := receiverDebt(300, 100); got != 0 {
		t.Fatalf("credit debt=%v", got)
	}
	settle, excess := clampSettle(150, 100)
	if settle != 100 || excess != 50 {
		t.Fatalf("clamp=%v/%v", settle, excess)
	}
	if got := ledgerBudget(100, 0); got != 0 {
		t.Fatalf("ledger after agent pay=%v", got)
	}
	if got := ledgerBudget(80, 100); got != 80 {
		t.Fatalf("ledger cap settle=%v", got)
	}
	if got := ledgerBudget(120, 80); got != 80 {
		t.Fatalf("ledger cap remaining=%v", got)
	}
	apply, cash := splitLedger(40, 60, 0)
	if apply != 0 || cash != 0 {
		t.Fatalf("ledger split remaining0=%v/%v", apply, cash)
	}
	apply, cash = splitLedger(40, 60, 70)
	if apply != 40 || cash != 30 {
		t.Fatalf("ledger split=%v/%v", apply, cash)
	}
	usd, cny := exclusiveCurrencyAmounts(false, 150)
	if usd != 150 || cny != 0 {
		t.Fatalf("usd lane=%v/%v", usd, cny)
	}
	usd, cny = exclusiveCurrencyAmounts(true, 150)
	if usd != 0 || cny != 150 {
		t.Fatalf("cny lane=%v/%v", usd, cny)
	}
}

func TestSplitSourceShareAndSettleSide(t *testing.T) {
	t.Parallel()

	// ombor 100 + agent 50 + extra 50 = 200; cargo 80 → agent 40, ombor 40
	if got := splitSourceShare(80, 100, 100, models.CashSettleSideAgent); got != 40 {
		t.Fatalf("agent share=%v want 40", got)
	}
	if got := splitSourceShare(80, 100, 100, models.CashSettleSideWarehouse); got != 40 {
		t.Fatalf("warehouse share=%v want 40", got)
	}
	if got := splitSourceShare(80, 100, 100, ""); got != 80 {
		t.Fatalf("full cargo=%v want 80", got)
	}
	if got := splitSourceShare(80, 0, 0, models.CashSettleSideAgent); got != 0 {
		t.Fatalf("zero total agent=%v", got)
	}

	chargedUSD, paidUSD, chargedCNY, paidCNY := applyPayableSideAmounts(
		200, 0, 100, 0, 100, 0,
		150, 0, 40, 0, 60, 0,
		models.CashSettleSideAgent,
	)
	if chargedUSD != 100 || paidUSD != 40 || chargedCNY != 0 || paidCNY != 0 {
		t.Fatalf("agent amounts charged=%v paid=%v", chargedUSD, paidUSD)
	}
	chargedUSD, paidUSD, _, _ = applyPayableSideAmounts(
		200, 0, 100, 0, 100, 0,
		150, 0, 40, 0, 60, 0,
		models.CashSettleSideWarehouse,
	)
	if chargedUSD != 100 || paidUSD != 60 {
		t.Fatalf("warehouse amounts charged=%v paid=%v", chargedUSD, paidUSD)
	}

	if !settleSideAllowsAgent("") || !settleSideAllowsWarehouse("") {
		t.Fatal("empty side should allow both ledgers")
	}
	if !settleSideAllowsAgent(models.CashSettleSideAgent) || settleSideAllowsWarehouse(models.CashSettleSideAgent) {
		t.Fatal("agent side should skip warehouse")
	}
	if settleSideAllowsAgent(models.CashSettleSideWarehouse) || !settleSideAllowsWarehouse(models.CashSettleSideWarehouse) {
		t.Fatal("warehouse side should skip agent")
	}
}

func TestAttachPayableClientsIncludesTransfer(t *testing.T) {
	t.Parallel()
	items := []models.CashPayableItem{
		{Kind: "tracking", ID: 1},
		{Kind: "transfer", ID: 7},
		{Kind: "tracking", ID: 99},
	}
	clients := map[string][]models.CashPayableClient{
		payableClientKey("tracking", 1): {{ReceiverID: 2, ReceiverName: "Ali", RemainingUSD: 300}},
		payableClientKey("transfer", 7): {
			{ReceiverID: 3, ReceiverName: "Ali", RemainingUSD: 50},
			{ReceiverID: 4, ReceiverName: "Vali", RemainingUSD: 80},
		},
	}
	attachPayableClients(items, clients)
	if len(items[0].Clients) != 1 || items[0].Clients[0].RemainingUSD != 300 {
		t.Fatalf("tracking clients=%+v", items[0].Clients)
	}
	if len(items[1].Clients) != 2 {
		t.Fatalf("transfer clients=%+v", items[1].Clients)
	}
	if items[2].Clients == nil || len(items[2].Clients) != 0 {
		t.Fatalf("missing clients should be empty slice, got %#v", items[2].Clients)
	}
}

func TestSumPayableUnpaidAndReceiverNetBalance(t *testing.T) {
	t.Parallel()
	items := []models.CashPayableItem{
		{RemainingUSD: 100, RemainingCNY: 720},
		{RemainingUSD: 50, RemainingCNY: 360},
		{RemainingUSD: -10, RemainingCNY: -72},
	}
	unpaidUSD, unpaidCNY := sumPayableUnpaidTotals(items)
	if unpaidUSD != 140 || unpaidCNY != 1008 {
		t.Fatalf("unpaid=%v/%v", unpaidUSD, unpaidCNY)
	}

	// To'lov balansni kamaytiradi: +1000 − 500 to'lov → +500.
	afterCreditPayUSD, afterCreditPayCNY := receiverNetBalance(1000, 0, 500, 0)
	if afterCreditPayUSD != 500 || afterCreditPayCNY != 0 {
		t.Fatalf("credit pay balance=%v/%v", afterCreditPayUSD, afterCreditPayCNY)
	}
	// −1000 (advance 0, tracking_in 1000) − yana 500 to'lov → −1500.
	afterDebtPayUSD, afterDebtPayCNY := receiverNetBalance(0, 0, 1500, 0)
	if afterDebtPayUSD != -1500 || afterDebtPayCNY != 0 {
		t.Fatalf("debt pay balance=%v/%v", afterDebtPayUSD, afterDebtPayCNY)
	}
	creditUSD, creditCNY := receiverNetBalance(200, 1440, unpaidUSD, unpaidCNY)
	if creditUSD != 60 || creditCNY != 432 {
		t.Fatalf("credit=%v/%v", creditUSD, creditCNY)
	}
}

func TestSumAgentPayableUnpaidTotals(t *testing.T) {
	t.Parallel()
	items := []models.CashPayableItem{
		{RemainingUSD: 100, RemainingCNY: 720, AgentRemainingUSD: 80, AgentRemainingCNY: 500},
		{RemainingUSD: 50, RemainingCNY: 360, AgentRemainingUSD: 0, AgentRemainingCNY: 200},
		{RemainingUSD: 10, RemainingCNY: 72, AgentRemainingUSD: -5, AgentRemainingCNY: 0.001},
	}
	unpaidUSD, unpaidCNY := sumAgentPayableUnpaidTotals(items)
	if unpaidUSD != 80 || unpaidCNY != 700 {
		t.Fatalf("agent unpaid=%v/%v", unpaidUSD, unpaidCNY)
	}
}

func TestLeftoverAdvanceCoversNegativeBalance(t *testing.T) {
	t.Parallel()

	if got := leftoverAdvance(80, 100); got != 0 {
		t.Fatalf("qarz leftover=%v want 0", got)
	}
	if got := leftoverAdvance(150, 100); got != 50 {
		t.Fatalf("excess leftover=%v want 50", got)
	}
	if got := leftoverAdvance(80, 0); got != 80 {
		t.Fatalf("no tracking leftover=%v want 80", got)
	}

	// Oldindan 80, balans −100 (tracking_in) → Oldindan 0, balans −20, qarz saqlanadi.
	raw := 80.0
	trackingIn := 100.0
	unpaid := 50.0
	avail := leftoverAdvance(raw, trackingIn)
	allocs, left := allocateAdvanceToUnpaid(avail, []unpaidCashSource{
		{Kind: "tracking", SourceID: 1, RemainingUSD: unpaid},
	}, false)
	if len(allocs) != 0 || left != 0 {
		t.Fatalf("cover balans first: allocs=%+v leftover=%v", allocs, left)
	}
	adv := leftoverAdvance(raw, trackingIn)
	bal, _ := receiverNetBalance(raw, 0, trackingIn, 0)
	debt := receiverDebt(adv, unpaid)
	if adv != 0 || bal != -20 || debt != 50 {
		t.Fatalf("after oldindan: oldindan=%v balans=%v qarz=%v", adv, bal, debt)
	}

	// Oldindan 150 yetadi: avval −100 yopiladi, 50 unpaid FIFO.
	raw = 150
	avail = leftoverAdvance(raw, trackingIn)
	allocs, left = allocateAdvanceToUnpaid(avail, []unpaidCashSource{
		{Kind: "tracking", SourceID: 1, RemainingUSD: unpaid},
	}, false)
	if len(allocs) != 1 || allocs[0].AmountUSD != 50 || left != 0 {
		t.Fatalf("cover then unpaid: %+v leftover=%v", allocs, left)
	}
	rawAfterApply := roundMoney(raw - allocs[0].AmountUSD)
	adv = leftoverAdvance(rawAfterApply, trackingIn)
	bal, _ = receiverNetBalance(rawAfterApply, 0, trackingIn, 0)
	debt = receiverDebt(adv, 0)
	if adv != 0 || bal != 0 || debt != 0 {
		t.Fatalf("fully covered: oldindan=%v balans=%v qarz=%v", adv, bal, debt)
	}

	// Qarz yo‘q: oldindan 80, unpaid 50 → 50 yechiladi, 30 float.
	allocs, left = allocateAdvanceToUnpaid(leftoverAdvance(80, 0), []unpaidCashSource{
		{Kind: "tracking", SourceID: 1, RemainingUSD: 50},
	}, false)
	if len(allocs) != 1 || allocs[0].AmountUSD != 50 || left != 30 {
		t.Fatalf("unpaid only: %+v leftover=%v", allocs, left)
	}
}

func TestCashPayableItemOpen(t *testing.T) {
	t.Parallel()
	if cashPayableItemOpen(0, -4000, 0, 0) {
		t.Fatal("overpay should be closed")
	}
	if cashPayableItemOpen(0, 0, 0, 0) {
		t.Fatal("fully settled should be closed")
	}
	if !cashPayableItemOpen(3500, 1500, 0, 0) {
		t.Fatal("client remaining should stay open")
	}
	if !cashPayableItemOpen(0, 1500, 0, 0) {
		t.Fatal("agent remaining should stay open")
	}
	if !cashPayableItemOpen(0, 0, 0, 800) {
		t.Fatal("agent remaining CNY should stay open")
	}
}
