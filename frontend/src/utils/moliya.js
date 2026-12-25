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
  CASH_KIND.WAREHOUSE_PAYMENT_OUT, // mijoz ulushi bo'yicha ombor to'lovi
  CASH_KIND.AGENT_PAYMENT_OUT, // mijoz ulushi bo'yicha agent to'lovi
  CASH_KIND.RECEIVER_CROSS_SETTLE,
]

export const CHIQIM_KINDS = [
  CASH_KIND.AGENT_PAYMENT_OUT,
  CASH_KIND.AGENT_ADVANCE_GRANT,
  CASH_KIND.AGENT_ADVANCE_APPLY,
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
      return 'Agentga avans'
    case CASH_KIND.AGENT_PAYMENT_OUT:
      return "To'lov"
    case CASH_KIND.AGENT_ADVANCE_APPLY:
      return "Avansdan to'lov"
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

/** Mijoz qatori agent avansidan yopilgan: mijoz balansiga ta'sir qilmaydi. */
export function isAgentAdvanceSettle(item) {
  return item?.kind === CASH_KIND.RECEIVER_CROSS_SETTLE && item?.parent_kind === CASH_KIND.AGENT_ADVANCE_APPLY
}

/** Jadval uchun: mijoz qatori agent avansidan yopilgan bo'lsa, shuni ko'rsatadi. */
export function cashMovementLabel(item) {
  if (isAgentAdvanceSettle(item)) {
    return getCashKindLabel(CASH_KIND.AGENT_ADVANCE_APPLY)
  }
  return getCashKindLabel(item?.kind)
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

/** Manba ichidagi hali to‘lanmagan mijoz pozitsiyalari. */
export function clientsNeedingPay(item) {
  const list = Array.isArray(item?.clients) ? item.clients : []
  return list.filter(
    (row) =>
      (Number(row?.remaining_usd) > 0.004 || Number(row?.remaining_cny) > 0.004) &&
      Number(row?.receiver_id) > 0,
  )
}

export function roundMoney(value) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0
}

/** Input qiymatini summaga: noto'g'ri yoki manfiy bo'lsa 0, 2 xonagacha yaxlitlanadi. */
export function parseMoneyInput(value) {
  const n = roundMoney(value)
  return n > 0 ? n : 0
}

/** Formaga oldindan qo'yiladigan qiymat: 0 bo'lsa bo'sh. */
export function moneyInputValue(value) {
  const n = roundMoney(value)
  return n > 0.004 ? String(n) : ''
}

/** Bir martalik so'rov kaliti: qayta urinish ikki marta to'lamasligi uchun. */
export function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
}

const RECEIVER_ACCOUNT_KEYS = [
  'deposited',
  'spent',
  'advance',
  'debt',
  'balance',
  'unpaid_agent',
  'unpaid_warehouse',
  'unpaid_total',
  'final',
]

/** receiver-unpaid javobidan mijoz hisobi ko'rsatkichlari (USD/CNY, son). */
export function receiverAccountFromResponse(data) {
  const account = {}
  for (const key of RECEIVER_ACCOUNT_KEYS) {
    account[`${key}_usd`] = roundMoney(data?.[`${key}_usd`])
    account[`${key}_cny`] = roundMoney(data?.[`${key}_cny`])
  }
  return account
}

export const EMPTY_RECEIVER_ACCOUNT = receiverAccountFromResponse({})

/**
 * To'lov mijoz hisobiga qanday ta'sir qiladi: avval oldindan to'lovdan yechiladi,
 * yetmagani qarzga o'tadi. balance — mijozning hozirgi net balansi (manfiy = qarz).
 */
export function advanceUsage(balance, pay) {
  const lane = (bal, amount) => {
    const value = Math.max(0, Number(amount) || 0)
    const available = Math.max(0, Number(bal) || 0)
    const fromAdvance = roundMoney(Math.min(value, available))
    return { fromAdvance, toDebt: roundMoney(value - fromAdvance) }
  }
  const usd = lane(balance?.usd, pay?.usd)
  const cny = lane(balance?.cny, pay?.cny)
  return {
    fromAdvance: { usd: usd.fromAdvance, cny: cny.fromAdvance },
    toDebt: { usd: usd.toDebt, cny: cny.toDebt },
  }
}

export function hasMoney(pair) {
  return Math.abs(Number(pair?.usd) || 0) > 0.004 || Math.abs(Number(pair?.cny) || 0) > 0.004
}

/**
 * Yakuniy holat (net − to'lanmagan) bo'yicha matn va rang.
 * Valyutalar alohida: biri ortiqcha, biri kamomad bo'lishi mumkin.
 */
export function receiverFinalStatus(finalUsd, finalCny) {
  const usd = roundMoney(finalUsd)
  const cny = roundMoney(finalCny)
  const due = { usd: usd < -0.004 ? -usd : 0, cny: cny < -0.004 ? -cny : 0 }
  const extra = { usd: usd > 0.004 ? usd : 0, cny: cny > 0.004 ? cny : 0 }
  if (hasMoney(due)) {
    return { tone: 'neg', label: "Yana to'lashi kerak", due, extra }
  }
  if (hasMoney(extra)) {
    return { tone: 'pos', label: 'Ortiqcha (keyingi yuklar uchun)', due, extra }
  }
  return { tone: 'neutral', label: 'Hisob yopiq', due, extra }
}

/** Payable qatorlaridan avansdan to'lash mumkin bo'lgan mijoz pozitsiyalari. */
export function agentAdvancePositions(items) {
  const rows = []
  for (const item of Array.isArray(items) ? items : []) {
    for (const client of Array.isArray(item?.clients) ? item.clients : []) {
      const owed = {
        usd: roundMoney(Math.max(0, Math.min(Number(client?.remaining_usd) || 0, agentRemainingUsd(item)))),
        cny: roundMoney(Math.max(0, Math.min(Number(client?.remaining_cny) || 0, agentRemainingCny(item)))),
      }
      if (!(Number(client?.receiver_id) > 0) || !hasMoney(owed)) continue
      rows.push({
        key: `${item.kind}:${item.id}:r${client.receiver_id}`,
        kind: item.kind,
        id: item.id,
        label: item.label,
        receiver_id: client.receiver_id,
        receiver_name: client.receiver_name,
        owed,
      })
    }
  }
  return rows
}

/** Avansdan to'lov limiti: min(mijoz pozitsiyasi qoldig'i, agent avansi). */
export function agentAdvancePayLimit(position, advance) {
  const lane = (owed, available) => roundMoney(Math.max(0, Math.min(Number(owed) || 0, Number(available) || 0)))
  return {
    usd: lane(position?.owed?.usd, advance?.usd),
    cny: lane(position?.owed?.cny, advance?.cny),
  }
}

/** Kiritilgan summa agent avansidan oshadimi (har valyuta alohida). */
export function exceedsAgentAdvance(pay, advance) {
  const over = (amount, available) => roundMoney(amount) - roundMoney(Math.max(0, Number(available) || 0)) > 0.004
  return over(pay?.usd, advance?.usd) || over(pay?.cny, advance?.cny)
}

/** POST /cash-movements/receiver-pay payload. */
export function buildReceiverPayPayload({
  receiverId,
  source,
  agent = {},
  warehouse = {},
  comment = '',
  idempotencyKey,
}) {
  const payload = {
    receiver_id: Number(receiverId),
    agent_usd: parseMoneyInput(agent.usd),
    agent_cny: parseMoneyInput(agent.cny),
    warehouse_usd: parseMoneyInput(warehouse.usd),
    warehouse_cny: parseMoneyInput(warehouse.cny),
    comment: String(comment || '').trim(),
    idempotency_key: idempotencyKey,
  }
  if (source?.kind === 'transfer') payload.warehouse_transfer_id = Number(source.id)
  else payload.tracking_id = Number(source?.id)
  return payload
}

export function receiverPayPayloadHasAmount(payload) {
  return ['agent_usd', 'agent_cny', 'warehouse_usd', 'warehouse_cny'].some(
    (key) => Number(payload?.[key]) > 0.004,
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
