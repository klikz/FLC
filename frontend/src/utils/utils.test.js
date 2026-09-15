import { describe, expect, it } from 'vitest'

import { getErrorMessage, getSuccessMessage } from './apiMessages'
import { defaultMeasurementUnitId, emptyCargoItem } from './labels'
import {
  formatExceptionCodes,
  getExceptionCodeLabel,
  getExceptionStatusLabel,
  getKirimAcceptanceStatusLabel,
  getLoadStatusLabel,
} from './warehouseExceptions'
import { formatStatusProgress } from './zayavkaStatus'

describe('formatStatusProgress', () => {
  it.each([
    ['chala_ortildi', { shipped_cargo_quantity: 4 }, '10/4'],
    ['chala_omborda', { accepted_cargo_quantity: 7 }, '10/7'],
    [
      'chala_yolda_ichki',
      { accepted_ichki_quantity: 3, in_transit_ichki_quantity: 2 },
      '10/5',
    ],
    ['chala_ichki_omborda', { accepted_ichki_quantity: 6 }, '10/6'],
  ])('formats %s progress', (status, quantities, expected) => {
    expect(formatStatusProgress({ status, planned_cargo_quantity: 10, ...quantities })).toBe(
      expected,
    )
  })

  it('does not show progress without a plan or supported status', () => {
    expect(formatStatusProgress({ status: 'chala_ortildi' })).toBe('')
    expect(formatStatusProgress({ status: 'unknown', planned_cargo_quantity: 10 })).toBe('')
  })
})

describe('warehouse exception labels', () => {
  it('maps known values and preserves unknown values', () => {
    expect(getExceptionCodeLabel('damaged')).toBe('Defekt / shikastlangan')
    expect(getExceptionStatusLabel('custom')).toBe('custom')
    expect(getLoadStatusLabel('partial')).toBe('Qisman ortilgan')
  })

  it('formats comma-separated exception codes', () => {
    expect(formatExceptionCodes('damaged, wrong_item')).toBe(
      "Defekt / shikastlangan, Noto'g'ri mahsulot",
    )
    expect(formatExceptionCodes()).toBe('')
  })

  it('maps kirim acceptance status from warehouse quantities', () => {
    expect(getKirimAcceptanceStatusLabel({ shipped_quantity: 10 })).toBe('Qabul kutilmoqda')
    expect(
      getKirimAcceptanceStatusLabel({
        shipped_quantity: 10,
        accepted_quantity: 4,
        rejected_quantity: 1,
      }),
    ).toBe('Qisman qabul qilingan')
    expect(
      getKirimAcceptanceStatusLabel({
        shipped_quantity: 10,
        accepted_quantity: 8,
        rejected_quantity: 2,
        is_complete: true,
      }),
    ).toBe('Yakunlangan')
  })
})

describe('API messages', () => {
  it('translates backend and network errors', () => {
    expect(getErrorMessage({ response: { data: { error: 'invalid credentials' } } })).toBe(
      "Login yoki parol noto'g'ri",
    )
    expect(getErrorMessage({ message: 'Network Error' })).toBe("Server bilan bog'lanib bo'lmadi")
  })

  it('includes the route name for denied requests', () => {
    expect(
      getErrorMessage({ response: { status: 403, data: { route_name: 'Omborlar' } } }),
    ).toBe("Ruxsat yo'q: Omborlar")
  })

  it('derives success messages from response metadata', () => {
    expect(
      getSuccessMessage({ data: {}, config: { method: 'post', url: '/api/zayavkas' } }),
    ).toBe('Zayavka muvaffaqiyatli yaratildi')
  })
})

describe('emptyCargoItem', () => {
  it('returns a fresh empty cargo form model', () => {
    const first = emptyCargoItem()
    const second = emptyCargoItem()

    expect(first).toEqual({
      name: '',
      model: '',
      quantity: '',
      weight: '',
      volume_m3: '',
      measurement_unit_id: '',
      batch: '',
    })
    expect(first).not.toBe(second)
  })

  it('accepts a default measurement unit id', () => {
    expect(emptyCargoItem(3).measurement_unit_id).toBe('3')
  })
})

describe('defaultMeasurementUnitId', () => {
  it('finds Dona by short_name', () => {
    expect(
      defaultMeasurementUnitId([
        { id: 1, name: 'Kilogramm', short_name: 'kg' },
        { id: 2, name: 'Dona', short_name: 'dona' },
      ]),
    ).toBe('2')
  })
})
