package store

import (
	"errors"
	"math"
)

var ErrInvalidFxRate = errors.New("invalid usd_cny_rate")

func roundMoney(value float64) float64 {
	return math.Round(value*100) / 100
}

func toCNY(amountUSD, usdCnyRate float64) float64 {
	return roundMoney(amountUSD * usdCnyRate)
}

func resolveUsdCnyRate(requested, settingsRate float64) (float64, error) {
	if requested > 0 {
		return requested, nil
	}
	if settingsRate > 0 {
		return settingsRate, nil
	}
	return 0, ErrInvalidFxRate
}

func moneySnapshot(amountUSD, requestedRate, settingsRate float64) (usd, rate, cny float64, err error) {
	rate, err = resolveUsdCnyRate(requestedRate, settingsRate)
	if err != nil {
		return 0, 0, 0, err
	}
	usd = roundMoney(amountUSD)
	cny = toCNY(usd, rate)
	return usd, rate, cny, nil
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
