import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateTime } from '../../utils/formatters'
import { formatMoneyWithCny } from '../../utils/agentReport'
import { canVoidCashMovement, getCashKindLabel, isCashInKind } from '../../utils/moliya'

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
    if (isCashInKind(item.kind) || item.kind === 'receiver_advance_apply') {
      return item.receiver_name || `Qabul qiluvchi #${item.receiver_id}`
    }
    return item.agent_name || `Agent #${item.agent_id}`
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
                  {formatMoneyWithCny(item.amount_usd, item.amount_cny, item.usd_cny_rate)}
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
