import { describe, expect, it } from 'vitest'
import { agentRemainingUsd, clientsNeedingPay, formatPayableClients } from './moliya'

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
})

describe('agentRemainingUsd', () => {
  it('reads agent_remaining_usd for pay amount', () => {
    expect(agentRemainingUsd({ agent_remaining_usd: 1500, remaining_usd: 3500 })).toBe(1500)
    expect(agentRemainingUsd({ remaining_usd: 3500 })).toBe(0)
    expect(agentRemainingUsd(null)).toBe(0)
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
        ],
      }),
    ).toEqual([{ receiver_id: 1, remaining_usd: 100 }])
    expect(clientsNeedingPay(null)).toEqual([])
  })
})
