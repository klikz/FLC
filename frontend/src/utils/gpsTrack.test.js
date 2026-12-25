import { describe, expect, it } from 'vitest'
import { buildSegments, formatDistance, formatDuration, haversineMeters } from './gpsTrack'

describe('gpsTrack', () => {
  it('haversine: 0.01 daraja kenglik ~1112 m', () => {
    const d = haversineMeters({ lat: 41, lng: 69 }, { lat: 41.01, lng: 69 })
    expect(d).toBeGreaterThan(1100)
    expect(d).toBeLessThan(1125)
  })

  it('segment: masofa, vaqt va tezlik', () => {
    const [seg] = buildSegments([
      { lat: 41, lng: 69, recorded_at: '2026-01-01T10:00:00Z' },
      { lat: 41.01, lng: 69, recorded_at: '2026-01-01T10:01:00Z' },
    ])
    expect(seg.seconds).toBe(60)
    expect(seg.speedKmh).toBeGreaterThan(66)
    expect(seg.speedKmh).toBeLessThan(68)
    expect(seg.label).toContain('1.11 km')
    expect(seg.label).toContain('1 daq 0 s')
  })

  it('formatlar', () => {
    expect(formatDistance(250)).toBe('250 m')
    expect(formatDuration(3700)).toBe('1 soat 1 daq')
  })
})
