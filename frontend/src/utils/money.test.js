import { describe, expect, it } from 'vitest'
import { formatCnyApprox, formatUsd, roundMoney, toCny, toUsd } from './money'

describe('money helpers', () => {
  it('converts usd to cny with rate', () => {
    expect(toCny(100, 7.2)).toBe(720)
    expect(toUsd(720, 7.2)).toBe(100)
  })

  it('rounds money to cents', () => {
    expect(roundMoney(10.005)).toBe(10.01)
    expect(roundMoney(10.004)).toBe(10)
  })

  it('formats usd and cny preview', () => {
    expect(formatUsd(1200)).toContain('$')
    expect(formatCnyApprox(100, 7.2)).toContain('≈')
    expect(formatCnyApprox(100, 7.2)).toContain('¥')
  })
})
