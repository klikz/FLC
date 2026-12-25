import { describe, expect, it } from 'vitest'
import {
  isKirimCommentRequired,
  applyKirimField,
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

describe('applyKirimField', () => {
  const base = { received_quantity: 10, accepted_quantity: 10, rejected_quantity: 0 }

  it('derives rejected from accepted', () => {
    expect(applyKirimField(base, 'accepted_quantity', '7')).toMatchObject({ rejected_quantity: 3 })
  })

  it('moves received changes into accepted, keeping rejected', () => {
    expect(applyKirimField(base, 'received_quantity', '102')).toMatchObject({
      accepted_quantity: 102,
      rejected_quantity: 0,
    })
    expect(
      applyKirimField({ ...base, accepted_quantity: 8, rejected_quantity: 2 }, 'received_quantity', '7'),
    ).toMatchObject({ accepted_quantity: 5, rejected_quantity: 2 })
  })

  it('requires a comment only when received differs from expected', () => {
    expect(isKirimCommentRequired('10', 10)).toBe(false)
    expect(isKirimCommentRequired('102', 10)).toBe(true)
    expect(isKirimCommentRequired(8, 10)).toBe(true)
  })

  it('derives accepted from rejected and never goes negative', () => {
    expect(applyKirimField(base, 'rejected_quantity', '4')).toMatchObject({ accepted_quantity: 6 })
    expect(applyKirimField(base, 'rejected_quantity', '15')).toMatchObject({ accepted_quantity: 0 })
  })

  it('keeps null state', () => {
    expect(applyKirimField(null, 'accepted_quantity', '1')).toBeNull()
  })
})
