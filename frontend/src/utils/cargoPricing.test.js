import { describe, expect, it } from 'vitest'
import {
  allocateAmountByCW,
  buildPricedCargoLines,
  computeChargeableShares,
  summarizeLoad,
} from './cargoPricing'

describe('cargoPricing', () => {
  it('allocates by chargeable weight and keeps total', () => {
    const shares = computeChargeableShares(
      [
        { id: 1, weightKg: 10000, volumeM3: 20 },
        { id: 2, weightKg: 5000, volumeM3: 48 },
        { id: 3, weightKg: 2000, volumeM3: 9.6 },
      ],
      25000,
      120,
    )
    const priced = allocateAmountByCW(shares, 6000)
    const sum = priced.reduce((acc, item) => acc + item.amount, 0)
    expect(sum).toBe(6000)
    expect(priced[0].amount).toBe(priced[1].amount)
  })

  it('flags weight over but allows volume over in summary', () => {
    const summary = summarizeLoad(
      [
        { weightKg: 26000, volumeM3: 150, amount: 100 },
      ],
      25000,
      120,
      100,
    )
    expect(summary.weightOver).toBe(true)
    expect(summary.volumeOver).toBe(true)
    expect(summary.amountMatches).toBe(true)
  })

  it('builds priced lines from selected cargo', () => {
    const { lines, summary } = buildPricedCargoLines({
      selectedItems: [
        { id: 1, quantity: 10, weight: 1000, volume_m3: 4, name: 'A' },
        { id: 2, quantity: 5, weight: 500, volume_m3: 10, name: 'B' },
      ],
      shippedQuantities: { 1: 10, 2: 5 },
      maxWeightKg: 25000,
      maxVolumeM3: 120,
      totalAmount: 1000,
    })
    expect(lines).toHaveLength(2)
    expect(summary.allocatedAmount).toBe(1000)
    expect(summary.amountMatches).toBe(true)
  })

  it('allocates freight plus extra costs into line amounts', () => {
    const freight = 1000
    const extra = 200
    const { summary } = buildPricedCargoLines({
      selectedItems: [
        { id: 1, quantity: 10, weight: 1000, volume_m3: 4, name: 'A' },
        { id: 2, quantity: 5, weight: 500, volume_m3: 10, name: 'B' },
      ],
      shippedQuantities: { 1: 10, 2: 5 },
      maxWeightKg: 25000,
      maxVolumeM3: 120,
      totalAmount: freight + extra,
    })
    expect(summary.allocatedAmount).toBe(1200)
    expect(summary.amountMatches).toBe(true)
  })
})
