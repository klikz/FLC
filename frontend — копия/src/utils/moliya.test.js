import { describe, expect, it } from 'vitest'
import {
  agentPaidCny,
  agentPaidUsd,
  advanceUsage,
  agentRemainingUsd,
  buildReceiverPayPayload,
  canPayPositionParties,
  clientsNeedingPay,
  formatPayableClients,
  getCashKindLabel,
  parseMoneyInput,
  receiverFinalStatus,
  receiverPayPayloadHasAmount,
  receiverSidePayLimit,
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

describe('canPayPositionParties', () => {
  it('requires party id and the client share on that side', () => {
    expect(canPayPositionParties(null)).toBe(false)
    expect(
      canPayPositionParties({ agent_id: 3, agent_remaining_usd: 80, receiver_agent_owed_usd: 40 }),
    ).toBe(true)
    expect(
      canPayPositionParties({
        warehouse_id: 2,
        warehouse_remaining_cny: 40,
        receiver_warehouse_owed_cny: 40,
      }),
    ).toBe(true)
    // Agentda qoldiq bor, lekin bu mijoz o'z ulushini to'lab bo'lgan.
    expect(
      canPayPositionParties({ agent_id: 3, agent_remaining_usd: 80, receiver_agent_owed_usd: 0 }),
    ).toBe(false)
    expect(canPayPositionParties({ agent_remaining_usd: 80, receiver_agent_owed_usd: 80 })).toBe(
      false,
    )
  })
})

describe('receiverSidePayLimit', () => {
  it('caps by both client share and party remaining', () => {
    const item = {
      agent_remaining_usd: 30,
      receiver_agent_owed_usd: 50,
      agent_remaining_cny: 700,
      receiver_agent_owed_cny: 200,
      warehouse_remaining_usd: 100,
      receiver_warehouse_owed_usd: 50,
    }
    expect(receiverSidePayLimit(item, CASH_SETTLE_SIDE.AGENT)).toEqual({ usd: 30, cny: 200 })
    expect(receiverSidePayLimit(item, CASH_SETTLE_SIDE.WAREHOUSE)).toEqual({ usd: 50, cny: 0 })
    expect(receiverSidePayLimit(null, CASH_SETTLE_SIDE.AGENT)).toEqual({ usd: 0, cny: 0 })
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
