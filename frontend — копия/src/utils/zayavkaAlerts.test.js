import { describe, expect, it } from 'vitest'

import {
  ALERT_FILTERS,
  getEmptyAlertMessage,
  getExceptionWarehouseLink,
  getOverdueActionLink,
  shouldShowExceptionsSection,
  shouldShowOverdueSection,
} from './zayavkaAlerts'

describe('zayavka alerts helpers', () => {
  it('shows sections based on active filter', () => {
    expect(shouldShowOverdueSection(ALERT_FILTERS.ALL)).toBe(true)
    expect(shouldShowOverdueSection(ALERT_FILTERS.OVERDUE)).toBe(true)
    expect(shouldShowOverdueSection(ALERT_FILTERS.EXCEPTIONS)).toBe(false)

    expect(shouldShowExceptionsSection(ALERT_FILTERS.ALL)).toBe(true)
    expect(shouldShowExceptionsSection(ALERT_FILTERS.EXCEPTIONS)).toBe(true)
    expect(shouldShowExceptionsSection(ALERT_FILTERS.OVERDUE)).toBe(false)
  })

  it('returns empty-state messages for filters and totals', () => {
    expect(
      getEmptyAlertMessage({
        filter: ALERT_FILTERS.OVERDUE,
        summary: { total: 0 },
        overdueCount: 0,
        exceptionCount: 0,
        loading: false,
      }),
    ).toBe('Kechikkan muddatlar topilmadi')

    expect(
      getEmptyAlertMessage({
        filter: ALERT_FILTERS.EXCEPTIONS,
        summary: { total: 0 },
        overdueCount: 0,
        exceptionCount: 0,
        loading: false,
      }),
    ).toBe('Ochiq muammolar topilmadi')

    expect(
      getEmptyAlertMessage({
        filter: ALERT_FILTERS.ALL,
        summary: { total: 0 },
        overdueCount: 0,
        exceptionCount: 0,
        loading: false,
      }),
    ).toContain('Hozircha alertlar yo')

    expect(
      getEmptyAlertMessage({
        filter: ALERT_FILTERS.ALL,
        summary: { total: 2 },
        overdueCount: 1,
        exceptionCount: 1,
        loading: false,
      }),
    ).toBeNull()

    expect(
      getEmptyAlertMessage({
        filter: ALERT_FILTERS.ALL,
        summary: { total: 0 },
        overdueCount: 0,
        exceptionCount: 0,
        loading: true,
      }),
    ).toBeNull()
  })

  it('builds action and warehouse links', () => {
    expect(getOverdueActionLink({ type: 'overdue_loading', zayavka_id: 5, entity_id: 5 })).toEqual({
      href: '/zayavka/5',
      label: 'Zayavka',
    })
    expect(getOverdueActionLink({ type: 'overdue_tracking', entity_id: 12 })).toEqual({
      href: '/tracking/12',
      label: 'Tracking',
    })
    expect(getOverdueActionLink({ type: 'overdue_transfer', entity_id: 7 })).toEqual({
      href: '/ombor/ichki/transfer/7',
      label: 'Transfer',
    })
    expect(getExceptionWarehouseLink('ichki')).toBe('/ombor/ichki/muammolar')
    expect(getExceptionWarehouseLink('tashqi')).toBe('/ombor/muammolar')
    expect(
      getExceptionWarehouseLink('tashqi', { warehouseId: 4, exceptionId: 8 }),
    ).toBe('/ombor/muammolar?warehouse_id=4&exception_id=8')
    expect(
      getExceptionWarehouseLink('ichki', { warehouse_id: 7, exception_id: 5 }),
    ).toBe('/ombor/ichki/muammolar?warehouse_id=7&exception_id=5')
  })
})
