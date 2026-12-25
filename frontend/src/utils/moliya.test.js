import { describe, expect, it } from 'vitest'
import {
  agentPaidCny,
  agentPaidUsd,
  advanceUsage,
  agentAdvancePayLimit,
  agentAdvancePositions,
  agentRemainingUsd,
  buildReceiverPayPayload,
  cashMovementLabel,
  exceedsAgentAdvance,
  isAgentAdvanceSettle,
  clientsNeedingPay,
  formatPayableClients,
  getCashKindLabel,
  parseMoneyInput,
  receiverFinalStatus,
  receiverPayPayloadHasAmount,
  CASH_KIND,
  CASH_SETTLE_SIDE,
} from './moliya'

describe('formatPayableClients', () => {
  it('formats tracking and transfer client remaining amounts', () => {
    expect(formatPayableClients([], (n) => `$${n}`)).toBe('—')
    expect(
      formatPayableClients(
        [
          { receiver_name: 'Ali', remaining_usd: 300 },
          { receiver_id: 4, remaining_usd: 80 },
        ],
        (n) => `$${n}`,
      ),
    ).toBe('Ali $300; #4 $80')
  })

  it('formats dual currency remaining by default', () => {
    expect(
      formatPayableClients([
        { receiver_name: 'Ali', remaining_usd: 300, remaining_cny: 2100 },
      ]),
    ).toContain('Ali')
    expect(
      formatPayableClients([
        { receiver_name: 'Ali', remaining_usd: 300, remaining_cny: 2100 },
      ]),
    ).toContain('¥')
  })
})

describe('agentRemainingUsd', () => {
  it('reads agent_remaining_usd for pay amount', () => {
    expect(agentRemainingUsd({ agent_remaining_usd: 1500, remaining_usd: 3500 })).toBe(1500)
    expect(agentRemainingUsd({ remaining_usd: 3500 })).toBe(0)
    expect(agentRemainingUsd(null)).toBe(0)
  })
})

describe('agentPaidUsd', () => {
  it('uses agent remaining, not mixed cash paid', () => {
    expect(
      agentPaidUsd({
        charged_usd: 450,
        paid_usd: 300,
        agent_remaining_usd: 200,
      }),
    ).toBe(250)
    expect(agentPaidUsd({ charged_usd: 200, agent_remaining_usd: 200 })).toBe(0)
    expect(agentPaidUsd({ charged_usd: 100, agent_remaining_usd: 140 })).toBe(0)
    expect(agentPaidUsd(null)).toBe(0)
  })
})

describe('agentPaidCny', () => {
  it('uses agent remaining, not mixed cash paid', () => {
    expect(
      agentPaidCny({
        charged_cny: 455,
        paid_cny: 303,
        agent_remaining_cny: 202,
      }),
    ).toBe(253)
  })
})

describe('clientsNeedingPay', () => {
  it('keeps only clients with remaining and receiver_id', () => {
    expect(
      clientsNeedingPay({
        clients: [
          { receiver_id: 1, remaining_usd: 100 },
          { receiver_id: 2, remaining_usd: 0 },
          { remaining_usd: 50 },
          { receiver_id: 3, remaining_usd: 0, remaining_cny: 80 },
        ],
      }),
    ).toEqual([
      { receiver_id: 1, remaining_usd: 100 },
      { receiver_id: 3, remaining_usd: 0, remaining_cny: 80 },
    ])
    expect(clientsNeedingPay(null)).toEqual([])
  })
})

describe('buildReceiverPayPayload', () => {
  it('builds a single atomic payload with both currencies', () => {
    const payload = buildReceiverPayPayload({
      receiverId: '7',
      source: { kind: 'transfer', id: 12 },
      agent: { usd: '10.005', cny: '' },
      warehouse: { usd: '', cny: '300' },
      comment: '  izoh ',
      idempotencyKey: 'k1',
    })
    expect(payload).toEqual({
      receiver_id: 7,
      warehouse_transfer_id: 12,
      agent_usd: 10.01,
      agent_cny: 0,
      warehouse_usd: 0,
      warehouse_cny: 300,
      comment: 'izoh',
      idempotency_key: 'k1',
    })
    expect(receiverPayPayloadHasAmount(payload)).toBe(true)
    expect(
      receiverPayPayloadHasAmount(
        buildReceiverPayPayload({ receiverId: 1, source: { kind: 'tracking', id: 3 } }),
      ),
    ).toBe(false)
  })

  it('parses money input safely', () => {
    expect(parseMoneyInput('abc')).toBe(0)
    expect(parseMoneyInput('-5')).toBe(0)
    expect(parseMoneyInput('123.4500000001')).toBe(123.45)
  })
})

describe('getCashKindLabel', () => {
  it('labels cross settle', () => {
    expect(getCashKindLabel(CASH_KIND.RECEIVER_CROSS_SETTLE)).toBe("Bog'langan to'lov")
  })
})

describe('advanceUsage', () => {
  it('takes from advance first, the rest becomes debt', () => {
    expect(advanceUsage({ usd: 100, cny: 0 }, { usd: 60, cny: 0 })).toEqual({
      fromAdvance: { usd: 60, cny: 0 },
      toDebt: { usd: 0, cny: 0 },
    })
    expect(advanceUsage({ usd: 40, cny: 0 }, { usd: 70, cny: 10 })).toEqual({
      fromAdvance: { usd: 40, cny: 0 },
      toDebt: { usd: 30, cny: 10 },
    })
    expect(advanceUsage({ usd: -30, cny: 0 }, { usd: 20, cny: 0 }).toDebt.usd).toBe(20)
  })
})

describe('receiverFinalStatus', () => {
  it('labels due, extra and closed', () => {
    expect(receiverFinalStatus(-50, 0)).toMatchObject({
      tone: 'neg',
      due: { usd: 50, cny: 0 },
    })
    expect(receiverFinalStatus(850, 0)).toMatchObject({ tone: 'pos', extra: { usd: 850, cny: 0 } })
    expect(receiverFinalStatus(0.001, 0).label).toBe('Hisob yopiq')
    // Bir valyutada kamomad bo'lsa — "yana to'lashi kerak" ustun.
    expect(receiverFinalStatus(100, -20)).toMatchObject({ tone: 'neg', due: { usd: 0, cny: 20 } })
  })
})

describe('agentAdvancePositions', () => {
  it('lists open client shares capped by the agent remaining', () => {
    const rows = agentAdvancePositions([
      {
        kind: 'tracking',
        id: 7,
        label: '01A',
        agent_remaining_usd: 30,
        agent_remaining_cny: 0,
        clients: [
          { receiver_id: 1, receiver_name: 'A', remaining_usd: 50, remaining_cny: 10 },
          { receiver_id: 2, receiver_name: 'B', remaining_usd: 0, remaining_cny: 0 },
        ],
      },
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ key: 'tracking:7:r1', receiver_id: 1, owed: { usd: 30, cny: 0 } })
    expect(agentAdvancePositions(null)).toEqual([])
  })
})

describe('agentAdvancePayLimit', () => {
  it('caps by both the position and the advance in each currency', () => {
    const position = { owed: { usd: 100, cny: 50 } }
    expect(agentAdvancePayLimit(position, { usd: 60, cny: 80 })).toEqual({ usd: 60, cny: 50 })
    expect(agentAdvancePayLimit(null, { usd: 60, cny: 0 })).toEqual({ usd: 0, cny: 0 })
  })
})

describe('cashMovementLabel', () => {
  it('marks a client row settled from the agent advance', () => {
    expect(
      cashMovementLabel({ kind: CASH_KIND.RECEIVER_CROSS_SETTLE, parent_kind: CASH_KIND.AGENT_ADVANCE_APPLY }),
    ).toBe("Avansdan to'lov")
    expect(cashMovementLabel({ kind: CASH_KIND.RECEIVER_CROSS_SETTLE, parent_kind: CASH_KIND.AGENT_PAYMENT_OUT })).toBe(
      "Bog'langan to'lov",
    )
  })
})

describe('isAgentAdvanceSettle', () => {
  it('tells advance settlement from a payment on behalf of the client', () => {
    expect(isAgentAdvanceSettle({ kind: CASH_KIND.RECEIVER_CROSS_SETTLE, parent_kind: CASH_KIND.AGENT_ADVANCE_APPLY })).toBe(true)
    expect(isAgentAdvanceSettle({ kind: CASH_KIND.RECEIVER_CROSS_SETTLE, parent_kind: CASH_KIND.AGENT_PAYMENT_OUT })).toBe(false)
    expect(isAgentAdvanceSettle(null)).toBe(false)
  })
})

describe('exceedsAgentAdvance', () => {
  it('allows paying down to exactly zero and blocks anything above', () => {
    expect(exceedsAgentAdvance({ usd: 100, cny: 0 }, { usd: 100, cny: 0 })).toBe(false)
    expect(exceedsAgentAdvance({ usd: 100.01, cny: 0 }, { usd: 100, cny: 0 })).toBe(true)
    expect(exceedsAgentAdvance({ usd: 0, cny: 1 }, { usd: 100, cny: 0 })).toBe(true)
    expect(exceedsAgentAdvance({ usd: 1, cny: 0 }, { usd: -5, cny: 0 })).toBe(true)
  })
})
