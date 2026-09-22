import { describe, expect, it } from 'vitest'
import { agentPaidCny, agentPaidUsd, agentRemainingUsd, canPayPositionParties, clientsNeedingPay, formatPayableClients, getCashKindLabel, CASH_KIND } from './moliya'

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
  it('requires agent or warehouse remaining with party id', () => {
    expect(canPayPositionParties(null)).toBe(false)
    expect(canPayPositionParties({ agent_id: 3, agent_remaining_usd: 80 })).toBe(true)
    expect(canPayPositionParties({ warehouse_id: 2, warehouse_remaining_cny: 40 })).toBe(true)
    expect(
      canPayPositionParties({
        agent_id: 3,
        agent_remaining_usd: 80,
        warehouse_id: 2,
        warehouse_remaining_usd: 20,
      }),
    ).toBe(true)
    expect(canPayPositionParties({ agent_remaining_usd: 80 })).toBe(false)
    expect(canPayPositionParties({ agent_id: 3, remaining_usd: 50 })).toBe(false)
  })
})

describe('getCashKindLabel', () => {
  it('labels cross settle', () => {
    expect(getCashKindLabel(CASH_KIND.RECEIVER_CROSS_SETTLE)).toBe("Bog'langan to'lov")
  })
})
