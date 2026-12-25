import { describe, expect, it } from 'vitest'
import { NAV_SECTIONS, isSectionActive } from './navConfig'

const section = (key) => NAV_SECTIONS.find((item) => item.key === key)

describe('isSectionActive', () => {
  it('matches the section prefix and its sub-paths', () => {
    expect(isSectionActive(section('ombor'), '/ombor/ichki/balans/2/5')).toBe(true)
    expect(isSectionActive(section('zayavka'), '/zayavka')).toBe(true)
    expect(isSectionActive(section('tracking'), '/tracking/6')).toBe(true)
  })

  it('does not match other sections or partial words', () => {
    expect(isSectionActive(section('moliya'), '/ombor/balans')).toBe(false)
    expect(isSectionActive(section('tools'), '/toolsx')).toBe(false)
  })

  it('places GPS qurilmalar right before Sozlamalar on the right', () => {
    const keys = NAV_SECTIONS.map((item) => item.key)
    expect(keys.indexOf('gps')).toBe(keys.indexOf('tools') - 1)
    expect(section('gps').label).toBe('GPS qurilmalar')
    expect(section('gps').align).toBe('right')
    expect(isSectionActive(section('gps'), '/gps/test')).toBe(true)
  })

  it('has unique item paths', () => {
    const paths = NAV_SECTIONS.flatMap((item) => item.columns.flatMap((column) => column.items.map((link) => link.to)))
    expect(new Set(paths).size).toBe(paths.length)
  })
})
