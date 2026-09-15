package store

import (
	"errors"
	"testing"

	"logistics-backend/internal/models"
)

func TestValidateExceptionAmount(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name             string
		rejectedQuantity float64
		amountUSD        float64
		wantErr          error
	}{
		{name: "no rejection no amount", rejectedQuantity: 0, amountUSD: 0},
		{name: "rejection requires amount", rejectedQuantity: 2, amountUSD: 0, wantErr: ErrInvalidExceptionAmount},
		{name: "amount without rejection", rejectedQuantity: 0, amountUSD: 10, wantErr: ErrInvalidExceptionAmount},
		{name: "valid rejection amount", rejectedQuantity: 1, amountUSD: 25.5},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			err := validateExceptionAmount(tt.rejectedQuantity, tt.amountUSD)
			if tt.wantErr == nil && err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if tt.wantErr != nil && !errors.Is(err, tt.wantErr) {
				t.Fatalf("expected %v, got %v", tt.wantErr, err)
			}
		})
	}
}

func TestSummarizeAgentLedger(t *testing.T) {
	t.Parallel()

	summary := summarizeAgentLedger([]models.AgentLedgerEntry{
		{Direction: models.AgentLedgerDirectionPlus, AmountUSD: 100, AmountCNY: 720},
		{Direction: models.AgentLedgerDirectionPlus, AmountUSD: 50, AmountCNY: 360},
		{Direction: models.AgentLedgerDirectionMinus, AmountUSD: 30, AmountCNY: 216},
	})

	if summary.TotalPlusUSD != 150 {
		t.Fatalf("expected plus usd 150, got %v", summary.TotalPlusUSD)
	}
	if summary.TotalMinusUSD != 30 {
		t.Fatalf("expected minus usd 30, got %v", summary.TotalMinusUSD)
	}
	if summary.BalanceUSD != 120 {
		t.Fatalf("expected balance usd 120, got %v", summary.BalanceUSD)
	}
	if summary.TotalPlusCNY != 1080 {
		t.Fatalf("expected plus cny 1080, got %v", summary.TotalPlusCNY)
	}
	if summary.BalanceCNY != 864 {
		t.Fatalf("expected balance cny 864, got %v", summary.BalanceCNY)
	}
}

func TestMoneySnapshot(t *testing.T) {
	t.Parallel()

	usd, rate, cny, err := moneySnapshot(100, 0, 7.2)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if usd != 100 || rate != 7.2 || cny != 720 {
		t.Fatalf("unexpected snapshot: usd=%v rate=%v cny=%v", usd, rate, cny)
	}

	_, _, _, err = moneySnapshot(10, 0, 0)
	if !errors.Is(err, ErrInvalidFxRate) {
		t.Fatalf("expected ErrInvalidFxRate, got %v", err)
	}
}
