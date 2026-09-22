package store

import (
	"errors"
	"math"
	"strings"
)

var ErrInvalidMoneyInput = errors.New("invalid money input")

// Deprecated: kept so old tests compile until purged; no longer used for FX.
var ErrInvalidFxRate = errors.New("invalid usd_cny_rate")

const (
	CurrencyUSD = "USD"
	CurrencyCNY = "CNY"
)

func roundMoney(value float64) float64 {
	return math.Round(value*100) / 100
}

func normalizeCurrency(raw string) string {
	switch strings.ToUpper(strings.TrimSpace(raw)) {
	case CurrencyCNY, "YUAN":
		return CurrencyCNY
	default:
		return CurrencyUSD
	}
}

// Legacy shims — convert yo'q; yangi kod moneyPair/moneyInput ishlatsin.
func toCNY(amountUSD, usdCnyRate float64) float64 {
	_, _ = amountUSD, usdCnyRate
	return 0
}

func resolveUsdCnyRate(requested, settingsRate float64) (float64, error) {
	if requested > 0 {
		return requested, nil
	}
	if settingsRate > 0 {
		return settingsRate, nil
	}
	return 0, nil
}

func moneySnapshot(amountUSD, requestedRate, settingsRate float64) (usd, rate, cny float64, err error) {
	_, _ = requestedRate, settingsRate
	return roundMoney(amountUSD), 0, 0, nil
}

// moneyPair: convert yo'q. XOR (faqat biri) — cash settle/moneyInput uchun.
// Ikkalasi birga to'ldirilsa → xato.
func moneyPair(amountUSD, amountCNY float64) (cur string, usd, cny float64, err error) {
	usd = roundMoney(amountUSD)
	cny = roundMoney(amountCNY)
	hasUSD := usd > 0.004
	hasCNY := cny > 0.004
	if hasUSD && hasCNY {
		return "", 0, 0, ErrInvalidMoneyInput
	}
	if hasCNY {
		return CurrencyCNY, 0, cny, nil
	}
	if hasUSD {
		return CurrencyUSD, usd, 0, nil
	}
	return CurrencyUSD, 0, 0, nil
}

// moneyAmounts: harajat maydonlari — USD va CNY birga mumkin (convert yo'q).
// Qaytaradi currency label (CNY-only → CNY, aks holda USD) va ikkala summa.
func moneyAmounts(amountUSD, amountCNY float64) (cur string, usd, cny float64, err error) {
	usd = roundMoney(amountUSD)
	cny = roundMoney(amountCNY)
	if usd < 0 || cny < 0 {
		return "", 0, 0, ErrInvalidMoneyInput
	}
	if usd > 0.004 && cny > 0.004 {
		return CurrencyUSD, usd, cny, nil
	}
	if cny > 0.004 {
		return CurrencyCNY, 0, cny, nil
	}
	if usd > 0.004 {
		return CurrencyUSD, usd, 0, nil
	}
	return CurrencyUSD, 0, 0, nil
}

// moneyInput: majburiy summa (convert yo'q). currency bo'sh bo'lsa maydondan infer.
func moneyInput(currency string, amountUSD, amountCNY float64) (cur string, usd, cny float64, err error) {
	cur = strings.ToUpper(strings.TrimSpace(currency))
	if cur == "" {
		if amountCNY > 0.004 && amountUSD <= 0.004 {
			cur = CurrencyCNY
		} else {
			cur = CurrencyUSD
		}
	}
	cur = normalizeCurrency(cur)
	switch cur {
	case CurrencyCNY:
		cny = roundMoney(amountCNY)
		if cny <= 0.004 {
			return "", 0, 0, ErrInvalidMoneyInput
		}
		return CurrencyCNY, 0, cny, nil
	default:
		usd = roundMoney(amountUSD)
		if usd <= 0.004 {
			return "", 0, 0, ErrInvalidMoneyInput
		}
		return CurrencyUSD, usd, 0, nil
	}
}

func chargeableCW(weightKg, volumeM3, maxWeightKg, maxVolumeM3 float64) float64 {
	weightShare := 0.0
	volumeShare := 0.0
	if maxWeightKg > 0 {
		weightShare = weightKg / maxWeightKg
	}
	if maxVolumeM3 > 0 {
		volumeShare = volumeM3 / maxVolumeM3
	}
	if weightShare > volumeShare {
		return weightShare
	}
	return volumeShare
}

// allocateAmountsByCW splits total across lines by max(weightShare, volumeShare).
func allocateAmountsByCW(weights, volumes []float64, maxWeightKg, maxVolumeM3, total float64) []float64 {
	n := len(weights)
	out := make([]float64, n)
	if n == 0 {
		return out
	}
	total = roundMoney(total)
	cws := make([]float64, n)
	sumCW := 0.0
	for i := 0; i < n; i++ {
		cws[i] = chargeableCW(weights[i], volumes[i], maxWeightKg, maxVolumeM3)
		sumCW += cws[i]
	}
	if sumCW <= 0 {
		even := total / float64(n)
		allocated := 0.0
		for i := 0; i < n; i++ {
			if i == n-1 {
				out[i] = roundMoney(total - allocated)
			} else {
				out[i] = roundMoney(even)
				allocated += out[i]
			}
		}
		return out
	}
	allocated := 0.0
	for i := 0; i < n; i++ {
		if i == n-1 {
			out[i] = roundMoney(total - allocated)
			continue
		}
		out[i] = roundMoney(total * (cws[i] / sumCW))
		allocated += out[i]
	}
	return out
}

