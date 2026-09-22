import { formatMoneyWithCny } from './agentReport'

export const CASH_SETTLE_SIDE = {
  AGENT: 'agent',
  WAREHOUSE: 'warehouse',
}

export const CASH_KIND = {
  RECEIVER_IN: 'receiver_in',
  RECEIVER_ADVANCE_IN: 'receiver_advance_in',
  RECEIVER_TRACKING_IN: 'receiver_tracking_in',
  AGENT_ADVANCE_GRANT: 'agent_advance_grant',
  AGENT_PAYMENT_OUT: 'agent_payment_out',
  AGENT_ADVANCE_APPLY: 'agent_advance_apply',
  RECEIVER_ADVANCE_APPLY: 'receiver_advance_apply',
  WAREHOUSE_PAYMENT_OUT: 'warehouse_payment_out',
  RECEIVER_CROSS_SETTLE: 'receiver_cross_settle',
}

export const KIRIM_KINDS = [
  CASH_KIND.RECEIVER_ADVANCE_IN,
  CASH_KIND.RECEIVER_TRACKING_IN,
  CASH_KIND.RECEIVER_ADVANCE_APPLY,
  CASH_KIND.RECEIVER_IN, // legacy
  CASH_KIND.WAREHOUSE_PAYMENT_OUT, // mijoz sahifasidan ombor to'lovi
  CASH_KIND.AGENT_PAYMENT_OUT, // mijoz sahifasidan agent to'lovi
  CASH_KIND.RECEIVER_CROSS_SETTLE,
]

export const CHIQIM_KINDS = [
  CASH_KIND.AGENT_PAYMENT_OUT,
  CASH_KIND.AGENT_ADVANCE_GRANT, // legacy
  CASH_KIND.AGENT_ADVANCE_APPLY, // legacy
]

export const OMBOR_KINDS = [CASH_KIND.WAREHOUSE_PAYMENT_OUT]

export const ALL_CASH_KINDS = [...KIRIM_KINDS, ...CHIQIM_KINDS]

export const CASH_VOID_WINDOW_MS = 2 * 60 * 1000

export function canVoidCashMovement(createdAt, nowMs = Date.now()) {
  if (!createdAt) return false
  const created = new Date(createdAt).getTime()
  if (!Number.isFinite(created)) return false
  return nowMs - created < CASH_VOID_WINDOW_MS
}

export function getCashKindLabel(kind) {
  switch (kind) {
    case CASH_KIND.RECEIVER_IN:
      return 'Kirim'
    case CASH_KIND.RECEIVER_ADVANCE_IN:
      return 'Oldindan kirim'
    case CASH_KIND.RECEIVER_TRACKING_IN:
      return 'Tracking uchun'
    case CASH_KIND.AGENT_ADVANCE_GRANT:
      return 'Oldindan berish'
    case CASH_KIND.AGENT_PAYMENT_OUT:
      return "To'lov"
    case CASH_KIND.AGENT_ADVANCE_APPLY:
      return 'Oldindan hisobga'
    case CASH_KIND.RECEIVER_ADVANCE_APPLY:
      return 'Oldindan hisobga'
    case CASH_KIND.WAREHOUSE_PAYMENT_OUT:
      return 'Ombor to\'lov'
    case CASH_KIND.RECEIVER_CROSS_SETTLE:
      return "Bog'langan to'lov"
    default:
      return kind || '—'
  }
}

export function isCashInKind(kind) {
  return (
    kind === CASH_KIND.RECEIVER_IN ||
    kind === CASH_KIND.RECEIVER_ADVANCE_IN ||
    kind === CASH_KIND.RECEIVER_TRACKING_IN
  )
}

export function payableKey(item) {
  if (item?.receiver_id) {
    return `${item.kind}:${item.id}:r${item.receiver_id}`
  }
  return `${item.kind}:${item.id}`
}

/** Ombor qarz qoldig'i (USD). */
export function warehouseRemainingUsd(item) {
  const value = Number(item?.warehouse_remaining_usd)
  return Number.isFinite(value) ? value : 0
}

/** Ombor qarz qoldig'i (CNY). */
export function warehouseRemainingCny(item) {
  const value = Number(item?.warehouse_remaining_cny)
  return Number.isFinite(value) ? value : 0
}

export function hasWarehouseRemaining(item) {
  return warehouseRemainingUsd(item) > 0.004 || warehouseRemainingCny(item) > 0.004
}

/** Agent qarz qoldig'i (USD). */
export function agentRemainingUsd(item) {
  const value = Number(item?.agent_remaining_usd)
  return Number.isFinite(value) ? value : 0
}

/** Agent qarz qoldig'i (CNY). */
export function agentRemainingCny(item) {
  const value = Number(item?.agent_remaining_cny)
  return Number.isFinite(value) ? value : 0
}

export function hasAgentRemaining(item) {
  return agentRemainingUsd(item) > 0.004 || agentRemainingCny(item) > 0.004
}

function partyPaid(charged, remaining) {
  const chargedSafe = Number.isFinite(Number(charged)) ? Number(charged) : 0
  const remainingSafe = Number.isFinite(Number(remaining)) ? Number(remaining) : 0
  const paid = chargedSafe - remainingSafe
  return paid > 0 ? paid : 0
}

/** Agent uchun to'langan summa (USD): qarz − agent qoldiq. */
export function agentPaidUsd(item) {
  return partyPaid(item?.charged_usd, agentRemainingUsd(item))
}

/** Agent uchun to'langan summa (CNY): qarz − agent qoldiq. */
export function agentPaidCny(item) {
  return partyPaid(item?.charged_cny, agentRemainingCny(item))
}

/** Kirim jadvalidagi icon: agent va/yoki ombor qarzini to'lash. */
export function canPayPositionParties(item) {
  const agentOk = hasAgentRemaining(item) && Number(item?.agent_id) > 0
  const warehouseOk = hasWarehouseRemaining(item) && Number(item?.warehouse_id) > 0
  return agentOk || warehouseOk
}

/** Manba ichidagi hali to‘lanmagan mijoz pozitsiyalari. */
export function clientsNeedingPay(item) {
  const list = Array.isArray(item?.clients) ? item.clients : []
  return list.filter(
    (row) =>
      (Number(row?.remaining_usd) > 0.004 || Number(row?.remaining_cny) > 0.004) &&
      Number(row?.receiver_id) > 0,
  )
}

/** Pay forma uchun asosiy valyuta: CNY-only bo‘lsa CNY, aks holda USD. */
export function pickPayableCurrency(usdRem, cnyRem) {
  const usd = Number(usdRem) || 0
  const cny = Number(cnyRem) || 0
  if (cny > 0.004 && !(usd > 0.004)) return 'CNY'
  return 'USD'
}

export function formatPayableClients(clients = [], formatMoney = formatMoneyWithCny) {
  const list = Array.isArray(clients) ? clients : []
  if (!list.length) return '—'
  return list
    .map((row) => {
      const name = row.receiver_name || (row.receiver_id ? `#${row.receiver_id}` : 'Mijoz')
      const amount =
        formatMoney.length <= 1
          ? formatMoney(row.remaining_usd)
          : formatMoney(row.remaining_usd, row.remaining_cny)
      return `${name} ${amount}`
    })
    .join('; ')
}

export function currentMonthRange() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const lastDay = new Date(y, now.getMonth() + 1, 0).getDate()
  return {
    from: `${y}-${m}-01`,
    to: `${y}-${m}-${String(lastDay).padStart(2, '0')}`,
  }
}
