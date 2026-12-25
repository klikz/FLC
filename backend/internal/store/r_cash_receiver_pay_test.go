package store

import (
	"errors"
	"testing"

	"logistics-backend/internal/models"
)

func TestMoneyLanes(t *testing.T) {
	t.Parallel()
	lanes := moneyLanes(100, 720)
	if len(lanes) != 2 || lanes[0].inCNY || lanes[0].amount != 100 || !lanes[1].inCNY || lanes[1].amount != 720 {
		t.Fatalf("both lanes=%+v", lanes)
	}
	if lanes := moneyLanes(0, 50.004); len(lanes) != 1 || !lanes[0].inCNY || lanes[0].currency() != CurrencyCNY {
		t.Fatalf("cny only=%+v", lanes)
	}
	if lanes := moneyLanes(0.001, 0); len(lanes) != 0 {
		t.Fatalf("dust lanes=%+v", lanes)
	}
}

func TestCheckLanesWithinLimit(t *testing.T) {
	t.Parallel()
	// Qisman to'lov va aynan qoldiq — ruxsat.
	if err := checkLanesWithinLimit(models.CashSettleSideAgent, 60, 0, 100, 0); err != nil {
		t.Fatalf("partial: %v", err)
	}
	if err := checkLanesWithinLimit(models.CashSettleSideAgent, 100, 500, 100, 500); err != nil {
		t.Fatalf("exact: %v", err)
	}
	// Float shovqini (100.001) xato emas.
	if err := checkLanesWithinLimit(models.CashSettleSideAgent, 100.001, 0, 100, 0); err != nil {
		t.Fatalf("float noise: %v", err)
	}
	// Oshib ketsa — jim kesish emas, xato.
	err := checkLanesWithinLimit(models.CashSettleSideWarehouse, 120, 0, 100, 0)
	var exceeds *CashAmountExceedsError
	if !errors.As(err, &exceeds) || !errors.Is(err, ErrCashAmountExceedsRemaining) {
		t.Fatalf("want exceeds error, got %v", err)
	}
	if exceeds.Side != models.CashSettleSideWarehouse || exceeds.RemainingUSD != 100 {
		t.Fatalf("exceeds=%+v", exceeds)
	}
	// CNY yo'lagi alohida tekshiriladi; manfiy limit 0 deb olinadi.
	if err := checkLanesWithinLimit(models.CashSettleSideAgent, 0, 10, 500, -5); err == nil {
		t.Fatal("cny over negative limit should fail")
	}
}

func TestAllocateSettleToReceiversBySideShare(t *testing.T) {
	t.Parallel()
	// Agentga 70 to'lov: mijozlar agent ulushi bo'yicha FIFO (A 50, B 40) → A 50, B 20.
	allocs := allocateSettleToReceivers(70, []unpaidReceiver{
		{ReceiverID: 1, ZayavkaID: 10, RemainingUSD: 50},
		{ReceiverID: 2, ZayavkaID: 11, RemainingUSD: 40},
	}, false)
	if len(allocs) != 2 || allocs[0].SourceID != 1 || allocs[0].AmountUSD != 50 ||
		allocs[1].SourceID != 2 || allocs[1].AmountUSD != 20 {
		t.Fatalf("allocs=%+v", allocs)
	}
}
