package store

import "testing"

func TestMoneyPair(t *testing.T) {
	t.Parallel()
	cur, usd, cny, err := moneyPair(100, 0)
	if err != nil || cur != CurrencyUSD || usd != 100 || cny != 0 {
		t.Fatalf("usd: %s %v %v %v", cur, usd, cny, err)
	}
	cur, usd, cny, err = moneyPair(0, 720)
	if err != nil || cur != CurrencyCNY || usd != 0 || cny != 720 {
		t.Fatalf("cny: %s %v %v %v", cur, usd, cny, err)
	}
	cur, usd, cny, err = moneyPair(0, 0)
	if err != nil || usd != 0 || cny != 0 {
		t.Fatalf("zero: %s %v %v %v", cur, usd, cny, err)
	}
	if _, _, _, err = moneyPair(10, 20); err == nil {
		t.Fatal("both should fail")
	}
}

func TestMoneyInputDualCurrency(t *testing.T) {
	t.Parallel()
	cur, usd, cny, err := moneyInput("USD", 100, 0)
	if err != nil || cur != CurrencyUSD || usd != 100 || cny != 0 {
		t.Fatalf("usd: cur=%s usd=%v cny=%v err=%v", cur, usd, cny, err)
	}
	cur, usd, cny, err = moneyInput("CNY", 0, 720)
	if err != nil || cur != CurrencyCNY || usd != 0 || cny != 720 {
		t.Fatalf("cny: cur=%s usd=%v cny=%v err=%v", cur, usd, cny, err)
	}
	cur, usd, cny, err = moneyInput("", 0, 500)
	if err != nil || cur != CurrencyCNY || usd != 0 || cny != 500 {
		t.Fatalf("infer cny: cur=%s usd=%v cny=%v err=%v", cur, usd, cny, err)
	}
	if _, _, _, err = moneyInput("USD", 0, 100); err == nil {
		t.Fatal("usd with zero amount should fail")
	}
}
