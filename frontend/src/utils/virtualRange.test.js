import { describe, expect, it } from 'vitest'
import { getVirtualRange } from './virtualRange'

describe('getVirtualRange', () => {
  it('starts at the top with overscan below only', () => {
    expect(getVirtualRange({ scrollTop: 0, height: 216, rowHeight: 36, count: 500, overscan: 4 })).toEqual({
      start: 0,
      end: 11,
    })
  })

  it('shifts the window while scrolling', () => {
    expect(getVirtualRange({ scrollTop: 3600, height: 216, rowHeight: 36, count: 500, overscan: 4 })).toEqual({
      start: 96,
      end: 111,
    })
  })

  it('clamps to the list end', () => {
    expect(getVirtualRange({ scrollTop: 99999, height: 216, rowHeight: 36, count: 20, overscan: 4 })).toEqual({
      start: 10,
      end: 20,
    })
    expect(getVirtualRange({ scrollTop: 360, height: 216, rowHeight: 36, count: 20, overscan: 4 })).toEqual({
      start: 6,
      end: 20,
    })
  })

  it('handles empty lists and negative scroll', () => {
    expect(getVirtualRange({ scrollTop: 0, height: 200, rowHeight: 36, count: 0 })).toEqual({ start: 0, end: 0 })
    expect(getVirtualRange({ scrollTop: -40, height: 72, rowHeight: 36, count: 10, overscan: 0 })).toEqual({
      start: 0,
      end: 3,
    })
  })
})
