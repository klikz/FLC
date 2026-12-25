import { describe, expect, it } from 'vitest'
import { getArrivalStatus, tripDays } from './trackingArrival'

const now = new Date(2026, 9, 21, 15, 30)

describe('getArrivalStatus', () => {
  it('marks overdue trackings as late', () => {
    const status = getArrivalStatus('2026-10-10', '2026-10-18', now)
    expect(status.tone).toBe('late')
    expect(status.daysLeft).toBe(-3)
    expect(status.label).toBe('3 kun kechikdi')
    expect(status.progress).toBe(100)
  })

  it('detects arrival today regardless of time of day', () => {
    const status = getArrivalStatus('2026-10-15', '2026-10-21', now)
    expect(status.tone).toBe('today')
    expect(status.daysLeft).toBe(0)
  })

  it('distinguishes soon and in-transit', () => {
    expect(getArrivalStatus('2026-10-20', '2026-10-23', now).tone).toBe('soon')
    const transit = getArrivalStatus('2026-10-19', '2026-10-29', now)
    expect(transit.tone).toBe('transit')
    expect(transit.daysLeft).toBe(8)
    expect(transit.progress).toBe(20)
  })

  it('handles missing expected date', () => {
    const status = getArrivalStatus('2026-10-19', '', now)
    expect(status.tone).toBe('unknown')
    expect(status.daysLeft).toBeNull()
    expect(status.progress).toBeNull()
  })
})

describe('tripDays', () => {
  it('counts days between dates and handles missing / reversed input', () => {
    expect(tripDays('2026-10-19', '2026-10-29')).toBe(10)
    expect(tripDays('2026-10-19', '2026-10-19')).toBe(0)
    expect(tripDays('2026-10-19', '2026-10-17')).toBe(-2)
    expect(tripDays('', '2026-10-17')).toBeNull()
  })
})
