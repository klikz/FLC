import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateTime } from '../../utils/formatters'
import { formatMoneyWithCny } from '../../utils/agentReport'
import {
  CASH_KIND,
  CASH_SETTLE_SIDE,
  advanceUsage,
  canVoidCashMovement,
  getCashKindLabel,
  hasMoney,
  isCashInKind,
  receiverFinalStatus,
} from '../../utils/moliya'

export function MoliyaSummary() {
  // Kassa vaqtincha berkitilgan — logikasi keyin ko'rib chiqiladi.
  return null
}

export function MoliyaMovementsTable({ movements, voidingId, onVoid }) {
  const [, setTick] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 15000)
    return () => clearInterval(timer)
  }, [])

  function counterpartyLabel(item) {
    if (item.receiver_id) {
      const name = item.receiver_name || `Qabul qiluvchi #${item.receiver_id}`
      if (item.kind === CASH_KIND.RECEIVER_CROSS_SETTLE && item.settle_side) {
        return `${name} → ${item.settle_side === CASH_SETTLE_SIDE.WAREHOUSE ? 'ombor' : 'agent'}`
      }
      return name
    }
    if (item.warehouse_id) {
      return item.warehouse_name || `Ombor #${item.warehouse_id}`
    }
    return item.agent_name || (item.agent_id ? `Agent #${item.agent_id}` : '—')
  }

  function sourceCell(item) {
    if (item.tracking_id) {
      return (
        <Link to={`/tracking/${item.tracking_id}`} className="table-action-link">
          Tracking #{item.tracking_id}
        </Link>
      )
    }
    if (item.warehouse_transfer_id) {
      return `Transfer #${item.warehouse_transfer_id}`
    }
    if (item.zayavka_id) {
      return (
        <Link to={`/zayavka/${item.zayavka_id}`} className="table-action-link">
          {item.zayavka_name || `Zayavka #${item.zayavka_id}`}
        </Link>
      )
    }
    return '—'
  }

  return (
    <div className="table-scroll moliya-table-wrap">
      <table className="data-table moliya-table">
        <thead>
          <tr>
            <th>Sana</th>
            <th>Tur</th>
            <th>Kontragent</th>
            <th>Summa</th>
            <th>Manba</th>
            <th>Kim</th>
            <th>Izoh</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {movements.map((item) => {
            const showVoid = !item.is_voided && canVoidCashMovement(item.created_at)
            return (
              <tr key={item.id} className={item.is_voided ? 'moliya-row--voided' : ''}>
                <td className="data-table__date">{formatDateTime(item.created_at)}</td>
                <td>
                  <span
                    className={`moliya-chip ${
                      isCashInKind(item.kind) ? 'moliya-chip--in' : 'moliya-chip--out'
                    }`}
                  >
                    {getCashKindLabel(item.kind)}
                  </span>
                </td>
                <td>{counterpartyLabel(item)}</td>
                <td
                  className={`moliya-amount ${
                    isCashInKind(item.kind) ? 'moliya-amount--in' : 'moliya-amount--out'
                  }`}
                >
                  {formatMoneyWithCny(item.amount_usd, item.amount_cny)}
                </td>
                <td>{sourceCell(item)}</td>
                <td>{item.created_by_username || '—'}</td>
                <td className="moliya-comment">{item.comment || '—'}</td>
                <td>
                  {showVoid ? (
                    <button
                      type="button"
                      className="danger-button danger-button--compact"
                      disabled={voidingId === item.id}
                      onClick={() => onVoid(item.id)}
                    >
                      {voidingId === item.id ? '...' : 'Bekor'}
                    </button>
                  ) : item.is_voided ? (
                    <span className="moliya-void-label">Bekor</span>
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
export function MoneyPairInputs({ label, limit, usd, cny, onUsd, onCny }) {
  const showUsd = Number(limit?.usd) > 0.004 || Number(usd) > 0
  const showCny = Number(limit?.cny) > 0.004 || Number(cny) > 0
  return (
    <>
      {showUsd ? (
        <label>
          {label} (USD)
          <input
            type="number"
            min="0"
            step="0.01"
            max={Number(limit?.usd) || undefined}
            value={usd}
            onChange={(e) => onUsd(e.target.value)}
          />
        </label>
      ) : null}
      {showCny ? (
        <label>
          {label} (CNY)
          <input
            type="number"
            min="0"
            step="0.01"
            max={Number(limit?.cny) || undefined}
            value={cny}
            onChange={(e) => onCny(e.target.value)}
          />
        </label>
      ) : null}
    </>
  )
}

function AccountCard({ title, hint, tone, children }) {
  return (
    <div className={`moliya-party-balance__item${tone ? ` moliya-party-balance__item--${tone}` : ''}`}>
      <span>{title}</span>
      <strong>{children}</strong>
      {hint ? <small className="moliya-party-balance__hint">{hint}</small> : null}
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
      <div className="moliya-party-balance">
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
        <p className="moliya-party-balance__note">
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
    <p className={`moliya-form-meta${hasMoney(usage.toDebt) ? ' moliya-form-meta--warn' : ''}`}>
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
