import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateTime } from '../../utils/formatters'
import { formatMoneyWithCny } from '../../utils/agentReport'
import {
  CASH_KIND,
  CASH_SETTLE_SIDE,
  advanceUsage,
  canVoidCashMovement,
  cashMovementLabel,
  hasMoney,
  isAgentAdvanceSettle,
  isCashInKind,
  receiverFinalStatus,
} from '../../utils/moliya'
import { Badge, Button } from '../../ui'

export function MoliyaSummary() {
  // Kassa vaqtincha berkitilgan — logikasi keyin ko'rib chiqiladi.
  return null
}

export function MoliyaMovementsTable({ movements, voidingId, onVoid, canVoid }) {
  const [, setTick] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 15000)
    return () => clearInterval(timer)
  }, [])

  // "Bog'langan to'lov" + ombor/agent to'lovi juftligi bitta qator: Mijoz → pul to'langan nom.
  const isPaymentOut = (x) => x.kind === CASH_KIND.WAREHOUSE_PAYMENT_OUT || x.kind === CASH_KIND.AGENT_PAYMENT_OUT
  const rows = useMemo(() => {
    const list = Array.isArray(movements) ? movements : []
    const byId = new Map(list.map((m) => [m.id, m]))
    const rootsWithChild = new Set()
    const merged = list.map((m) => {
      if (m.kind === CASH_KIND.RECEIVER_CROSS_SETTLE && m.parent_movement_id) {
        const root = byId.get(m.parent_movement_id)
        if (root && isPaymentOut(root)) {
          // Guruhdagi (root + valyuta/tomon qardoshlari) ichidan shu mijoz tomoniga mos to'lovni topamiz.
          const wantKind =
            m.settle_side === 'warehouse' ? CASH_KIND.WAREHOUSE_PAYMENT_OUT : CASH_KIND.AGENT_PAYMENT_OUT
          const group = list.filter((x) => isPaymentOut(x) && (x.id === root.id || x.parent_movement_id === root.id))
          const payer = group.find((x) => x.kind === wantKind) || root
          group.forEach((x) => rootsWithChild.add(x.id))
          const payee =
            payer.warehouse_name || payer.agent_name || m.parent_agent_name || (m.settle_side === 'warehouse' ? 'ombor' : 'agent')
          return { ...m, merged_payee: payee, merged_kind: payer.kind, comment: m.comment || payer.comment }
        }
      }
      if (m.kind === CASH_KIND.RECEIVER_CROSS_SETTLE && !m.parent_movement_id) {
        const fura = /^Fura (.+?) — /.exec(m.comment || '')
        if (fura) return { ...m, merged_payee: `Fura ${fura[1]}` }
      }
      return m
    })
    // Bir to'lovning USD va CNY yozuvlari bitta qatorga yig'iladi.
    const groups = new Map()
    const out = []
    for (const m of merged) {
      if (rootsWithChild.has(m.id)) continue
      if (!m.merged_payee) {
        out.push(m)
        continue
      }
      const key = [
        m.receiver_id,
        m.merged_payee,
        m.warehouse_transfer_id || '',
        m.tracking_id || '',
        m.zayavka_id || '',
        m.comment || '',
        String(m.created_at || '').slice(0, 19),
        m.is_voided ? 1 : 0,
      ].join('|')
      const existing = groups.get(key)
      if (existing) {
        existing.amount_usd = (Number(existing.amount_usd) || 0) + (Number(m.amount_usd) || 0)
        existing.amount_cny = (Number(existing.amount_cny) || 0) + (Number(m.amount_cny) || 0)
      } else {
        const row = { ...m }
        groups.set(key, row)
        out.push(row)
      }
    }
    return out
  }, [movements])

  function counterpartyLabel(item) {
    if (item.merged_payee) {
      const name = item.receiver_name || `Qabul qiluvchi #${item.receiver_id}`
      return `${name} → ${item.merged_payee}`
    }
    if (item.receiver_id) {
      const name = item.receiver_name || `Qabul qiluvchi #${item.receiver_id}`
      if (isAgentAdvanceSettle(item)) {
        return `${name} ← ${item.parent_agent_name || 'agent'} avansi`
      }
      if (item.kind === CASH_KIND.RECEIVER_CROSS_SETTLE && item.settle_side) {
        return `${name} → ${item.settle_side === CASH_SETTLE_SIDE.WAREHOUSE ? 'ombor' : 'agent'}`
      }
      return name
    }
    if (item.warehouse_id) {
      return item.warehouse_name || `Ombor #${item.warehouse_id}`
    }
    const agent = item.agent_name || (item.agent_id ? `Agent #${item.agent_id}` : '—')
    return item.settled_receivers ? `${agent} → ${item.settled_receivers}` : agent
  }

  function sourceCell(item) {
    if (item.tracking_id) {
      return (
        <Link to={`/tracking/${item.tracking_id}`} className="ui-link">
          Tracking #{item.tracking_id}
        </Link>
      )
    }
    if (item.warehouse_transfer_id) {
      return (
        <Link to={`/moliya/chiqim/transfer/${item.warehouse_transfer_id}`} className="ui-link">
          Transfer #{item.warehouse_transfer_id}
        </Link>
      )
    }
    if (item.zayavka_id) {
      return (
        <Link to={`/zayavka/${item.zayavka_id}`} className="ui-link">
          {item.zayavka_name || `Zayavka #${item.zayavka_id}`}
        </Link>
      )
    }
    return '—'
  }

  return (
    <div className="ui-table-wrap ui-table-wrap--tall">
      <table className="ui-table">
        <thead>
          <tr>
            <th>Sana</th>
            <th>Tur</th>
            <th>Kontragent</th>
            <th className="ui-num">Summa</th>
            <th>Manba</th>
            <th>Kim</th>
            <th>Izoh</th>
            <th className="ui-col-actions" />
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => {
            const showVoid =
              Boolean(onVoid) && !item.is_voided && canVoidCashMovement(item.created_at) && (!canVoid || canVoid(item))
            return (
              <tr key={item.id} className={item.is_voided ? 'is-disabled' : undefined}>
                <td className="ui-muted">{formatDateTime(item.created_at)}</td>
                <td>
                  <Badge tone={isCashInKind(item.kind) ? 'success' : 'warn'}>
                    {item.merged_payee ? "To'lov" : cashMovementLabel(item)}
                  </Badge>
                </td>
                <td>{counterpartyLabel(item)}</td>
                <td className={`ui-num ${isAgentAdvanceSettle(item) ? '' : isCashInKind(item.kind) ? 'ui-amount--in' : 'ui-amount--out'}`}>
                  {formatMoneyWithCny(item.amount_usd, item.amount_cny)}
                </td>
                <td>{sourceCell(item)}</td>
                <td>{item.created_by_username || '—'}</td>
                <td className="ui-truncate ui-col-comment">{item.comment || '—'}</td>
                <td className="ui-col-actions">
                  {showVoid ? (
                    <Button variant="danger" size="sm" disabled={voidingId === item.id} onClick={() => onVoid(item.id)}>
                      {voidingId === item.id ? '...' : 'Bekor qilish'}
                    </Button>
                  ) : item.is_voided ? (
                    <Badge tone="danger">Bekor qilingan</Badge>
                  ) : null}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Mijoz nomidan to'lov: tomon uchun USD va CNY maydonlari (faqat limiti bor valyuta). */
export function MoneyPairInputs({ label, limit, usd, cny, onUsd, onCny, noMax = false }) {
  const showUsd = Number(limit?.usd) > 0.004 || Number(usd) > 0
  const showCny = Number(limit?.cny) > 0.004 || Number(cny) > 0
  const field = (currency, value, max, onChange) => (
    <label className="ui-field">
      <span className="ui-field__label">
        {label} ({currency})
      </span>
      <input
        type="number"
        min="0"
        step="0.01"
        className="ui-input ui-input--num"
        max={noMax ? undefined : Number(max) || undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
  return (
    <>
      {showUsd ? field('USD', usd, limit?.usd, onUsd) : null}
      {showCny ? field('CNY', cny, limit?.cny, onCny) : null}
    </>
  )
}

function AccountCard({ title, hint, tone, children }) {
  return (
    <div className={`ui-stat${tone === 'pos' ? ' ui-stat--success' : tone === 'neg' ? ' ui-stat--danger' : ''}`}>
      <span className="ui-stat__label">{title}</span>
      <strong className="ui-stat__value ui-text-md">{children}</strong>
      {hint ? <small className="ui-field__hint">{hint}</small> : null}
    </div>
  )
}

/**
 * Mijoz hisobi: Oldindan to'lov · Qarz · To'lanmagan (agent/ombor) · Yakuniy holat.
 * single=false — barcha mijozlar jami (yakuniy holat ko'rsatilmaydi, mijozlar o'zaro yopilmaydi).
 */
export function ReceiverAccountPanel({ account, single = true }) {
  const a = account || {}
  const advance = { usd: a.advance_usd, cny: a.advance_cny }
  const debt = { usd: a.debt_usd, cny: a.debt_cny }
  const status = receiverFinalStatus(a.final_usd, a.final_cny)
  return (
    <>
      <div className="ui-stats">
        <AccountCard
          title="Oldindan to'lov"
          hint="Mijoz bergan, hali sarflanmagan pul"
          tone={hasMoney(advance) ? 'pos' : ''}
        >
          {formatMoneyWithCny(a.advance_usd, a.advance_cny)}
        </AccountCard>
        <AccountCard
          title="Qarz"
          hint="Kompaniya mijoz uchun to'lagan, mijoz qaytarmagan"
          tone={hasMoney(debt) ? 'neg' : ''}
        >
          {formatMoneyWithCny(a.debt_usd, a.debt_cny)}
        </AccountCard>
        <AccountCard
          title="To'lanmagan"
          hint={`Agent ${formatMoneyWithCny(a.unpaid_agent_usd, a.unpaid_agent_cny)} · Ombor ${formatMoneyWithCny(
            a.unpaid_warehouse_usd,
            a.unpaid_warehouse_cny,
          )}`}
        >
          {formatMoneyWithCny(a.unpaid_total_usd, a.unpaid_total_cny)}
        </AccountCard>
        {single ? (
          <AccountCard
            title="Yakuniy holat"
            hint={status.label}
            tone={status.tone === 'neutral' ? '' : status.tone}
          >
            {status.tone === 'neg'
              ? formatMoneyWithCny(status.due.usd, status.due.cny)
              : status.tone === 'pos'
                ? formatMoneyWithCny(status.extra.usd, status.extra.cny)
                : formatMoneyWithCny(0, 0)}
          </AccountCard>
        ) : null}
      </div>
      {single ? (
        <p className="ui-muted ui-text-sm">
          Jami kirim: {formatMoneyWithCny(a.deposited_usd, a.deposited_cny)} · Mijoz nomidan
          to&apos;langan: {formatMoneyWithCny(a.spent_usd, a.spent_cny)}
        </p>
      ) : null}
    </>
  )
}

/** To'lov oynasi: summa avval oldindan to'lovdan yechiladi, yetmagani qarzga o'tadi. */
export function AdvanceUsageNote({ balance, pay }) {
  if (!balance || !hasMoney(pay)) return null
  const usage = advanceUsage(balance, pay)
  return (
    <p className={`ui-banner ${hasMoney(usage.toDebt) ? 'ui-banner--warn' : 'ui-banner--info'}`}>
      Oldindan to&apos;lovdan yechiladi:{' '}
      <strong>{formatMoneyWithCny(usage.fromAdvance.usd, usage.fromAdvance.cny)}</strong>
      {hasMoney(usage.toDebt) ? (
        <>
          {' · '}qarzga o&apos;tadi:{' '}
          <strong>{formatMoneyWithCny(usage.toDebt.usd, usage.toDebt.cny)}</strong>
        </>
      ) : null}
    </p>
  )
}
