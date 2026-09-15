import { describe, expect, it } from 'vitest'
import {
  buildKirimAcceptPayload,
  isExceptionAmountRequired,
  validateKirimAcceptPayload,
} from './kirimAccept'

describe('kirimAccept utils', () => {
  it('requires amount when rejected quantity is positive', () => {
    expect(isExceptionAmountRequired(1)).toBe(true)
    expect(isExceptionAmountRequired(0)).toBe(false)
  })

  it('validates exception amount rules', () => {
    expect(validateKirimAcceptPayload({ rejected_quantity: 2, amount_usd: 0 })).toBe(
      'Muammo summasini USD ($) da kiriting',
    )
    expect(validateKirimAcceptPayload({ rejected_quantity: 0, amount_usd: 10 })).toBe(
      'Rad etilgan miqdor bo\'lmaganda summa kiritilmaydi',
    )
    expect(validateKirimAcceptPayload({ rejected_quantity: 1, amount_usd: 15 })).toBe('')
  })

  it('builds accept payload with conditional amount', () => {
    expect(
      buildKirimAcceptPayload({
        received_quantity: 10,
        accepted_quantity: 8,
        rejected_quantity: 2,
        amount_usd: '25.5',
        usd_cny_rate: '7.2',
        exception_code: 'damaged',
        comment: 'test',
      }),
    ).toEqual({
      received_quantity: 10,
      accepted_quantity: 8,
      rejected_quantity: 2,
      amount_usd: 25.5,
      usd_cny_rate: 7.2,
      exception_code: 'damaged',
      comment: 'test',
    })

    expect(
      buildKirimAcceptPayload({
        received_quantity: 10,
        accepted_quantity: 10,
        rejected_quantity: 0,
        amount_usd: '25.5',
        exception_code: 'damaged',
        comment: '',
      }).amount_usd,
    ).toBe(0)
  })
})
