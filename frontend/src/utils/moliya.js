export const CASH_KIND = {
  RECEIVER_IN: 'receiver_in',
  RECEIVER_ADVANCE_IN: 'receiver_advance_in',
  RECEIVER_TRACKING_IN: 'receiver_tracking_in',
  AGENT_ADVANCE_GRANT: 'agent_advance_grant',
  AGENT_PAYMENT_OUT: 'agent_payment_out',
  AGENT_ADVANCE_APPLY: 'agent_advance_apply',
  RECEIVER_ADVANCE_APPLY: 'receiver_advance_apply',
}

export const KIRIM_KINDS = [
  CASH_KIND.RECEIVER_ADVANCE_IN,
  CASH_KIND.RECEIVER_TRACKING_IN,
  CASH_KIND.RECEIVER_ADVANCE_APPLY,
  CASH_KIND.RECEIVER_IN, // legacy
]

export const CHIQIM_KINDS = [
  CASH_KIND.AGENT_PAYMENT_OUT,
  CASH_KIND.AGENT_ADVANCE_GRANT, // legacy
  CASH_KIND.AGENT_ADVANCE_APPLY, // legacy
]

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

/** Agentga −To'lov uchun qoldiq (mijoz remaining emas). */
export function agentRemainingUsd(item) {
  const value = Number(item?.agent_remaining_usd)
  return Number.isFinite(value) ? value : 0
}

/** Manba ichidagi hali to‘lanmagan mijoz pozitsiyalari. */
export function clientsNeedingPay(item) {
  const list = Array.isArray(item?.clients) ? item.clients : []
  return list.filter((row) => Number(row?.remaining_usd) > 0.004 && Number(row?.receiver_id) > 0)
}

export function formatPayableClients(clients = [], formatUsd) {
  const list = Array.isArray(clients) ? clients : []
  if (!list.length) return '—'
  return list
    .map((row) => {
      const name = row.receiver_name || (row.receiver_id ? `#${row.receiver_id}` : 'Mijoz')
      const amount = formatUsd ? formatUsd(row.remaining_usd) : row.remaining_usd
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
