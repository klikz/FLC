import { describe, expect, it } from 'vitest'
import {
  formatCnyAmount,
  formatMoneyWithCny,
  formatUsdAmount,
  getAgentLedgerEntryTypeLabel,
  getAgentLedgerSourceHref,
  getAgentLedgerSourceLabel,
} from './agentReport'

describe('agentReport utils', () => {
  it('formats entry type labels', () => {
    expect(getAgentLedgerEntryTypeLabel('tracking_charge')).toBe('Yuk ortish')
    expect(getAgentLedgerEntryTypeLabel('warehouse_exception_charge')).toBe('Muammo')
    expect(getAgentLedgerEntryTypeLabel('transfer_charge')).toBe('Ichki yuklash')
    expect(getAgentLedgerEntryTypeLabel('agent_payment')).toBe("To'lov")
  })

  it('formats source labels', () => {
    expect(
      getAgentLedgerSourceLabel({
        entry_type: 'tracking_charge',
        tracking_id: 12,
      }),
    ).toBe('Tracking #12')
    expect(
      getAgentLedgerSourceLabel({
        entry_type: 'warehouse_exception_charge',
        warehouse_exception_id: 5,
        warehouse_transfer_id: 3,
      }),
    ).toBe('Muammo #5')
    expect(
      getAgentLedgerSourceLabel({
        entry_type: 'agent_payment',
      }),
    ).toBe("Moliya to'lovi")
  })

  it('builds source detail links', () => {
    expect(
      getAgentLedgerSourceHref({
        entry_type: 'tracking_charge',
        tracking_id: 12,
      }),
    ).toBe('/tracking/12')
    expect(
      getAgentLedgerSourceHref({
        entry_type: 'agent_payment',
        tracking_id: 15,
      }),
    ).toBe('/tracking/15')
    expect(
      getAgentLedgerSourceHref({
        entry_type: 'warehouse_exception_charge',
        warehouse_exception_id: 5,
        warehouse_id: 7,
        warehouse_transfer_id: 3,
      }),
    ).toBe('/ombor/ichki/muammolar?warehouse_id=7&exception_id=5')
    expect(
      getAgentLedgerSourceHref({
        entry_type: 'warehouse_exception_charge',
        warehouse_exception_id: 8,
        warehouse_id: 4,
      }),
    ).toBe('/ombor/muammolar?warehouse_id=4&exception_id=8')
    expect(
      getAgentLedgerSourceHref({
        entry_type: 'warehouse_exception_charge',
        tracking_id: 9,
      }),
    ).toBe('/tracking/9')
  })

  it('formats CNY amounts', () => {
    expect(formatCnyAmount(1200)).toContain('¥')
  })

  it('formats USD with CNY snapshot preview', () => {
    expect(formatUsdAmount(100)).toContain('$')
    expect(formatMoneyWithCny(100, 720)).toContain('$')
    expect(formatMoneyWithCny(100, 720)).toContain('¥')
  })
})
