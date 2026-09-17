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
		models.CashKindAgentPaymentOut:      true,
		models.CashKindAgentAdvanceApply:    true,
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
	apply, cash := splitLedger(40, 60, 0)
	if apply != 0 || cash != 0 {
		t.Fatalf("ledger split remaining0=%v/%v", apply, cash)
	}
	apply, cash = splitLedger(40, 60, 70)
	if apply != 40 || cash != 30 {
		t.Fatalf("ledger split=%v/%v", apply, cash)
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

func TestCashPayableItemOpen(t *testing.T) {
	t.Parallel()
	if cashPayableItemOpen(0, -4000) {
		t.Fatal("overpay should be closed")
	}
	if cashPayableItemOpen(0, 0) {
		t.Fatal("fully settled should be closed")
	}
	if !cashPayableItemOpen(3500, 1500) {
		t.Fatal("client remaining should stay open")
	}
	if !cashPayableItemOpen(0, 1500) {
		t.Fatal("agent remaining should stay open")
	}
}
