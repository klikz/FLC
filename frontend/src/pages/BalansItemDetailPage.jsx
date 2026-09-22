import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchWarehouseBalanceItem } from '../services/api'
import { formatCnyMasked, formatUsdMasked, MONEY_MASK } from '../utils/money'
import {
  getExceptionCodeLabel,
  getExceptionStatusLabel,
} from '../utils/warehouseExceptions'

const BALANCE_STATUS_LABELS = {
  omborda: 'Omborda',
  yolda_ichki: "Yo'lda ichki-ombor",
  chiqarilgan: 'Chiqarilgan',
}

const TRANSFER_STATUS_LABELS = {
  in_transit: "Yo'lda",
  partially_received: 'Qisman qabul qilingan',
  received: 'Qabul qilingan',
}

function formatDateTime(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('uz-UZ')
}

function formatDate(value) {
  if (!value) return '—'
  return value
}

function costSourceLabel(row) {
  if (row.warehouse_transfer_id) return `Transfer #${row.warehouse_transfer_id}`
  if (row.tracking_id) return `Tracking #${row.tracking_id}`
  return '—'
}

function MetaCell({ label, children }) {
  return (
    <div className="bid-meta__cell">
      <span className="bid-meta__label">{label}</span>
      <span className="bid-meta__value">{children}</span>
    </div>
  )
}

function BalansItemDetailPage({ warehouseType = 'tashqi' }) {
  const { warehouseId, balanceItemId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const backPath =
    warehouseType === 'ichki'
      ? `/ombor/ichki/balans?warehouse_id=${warehouseId || ''}`
      : `/ombor/balans?warehouse_id=${warehouseId || ''}`

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const response = await fetchWarehouseBalanceItem(warehouseId, balanceItemId)
        if (active) setData(response)
      } catch {
        if (active) setData(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [warehouseId, balanceItemId])

  const item = data?.balance_item
  const warehouse = data?.warehouse
  const tracking = data?.tracking
  const kirimHistory = data?.kirim_history || []
  const exceptions = data?.exceptions || []
  const transfers = data?.transfers || []
  const costSummary = data?.cost_summary || {}
  const unitCosts = data?.unit_costs || []
  const canViewMoney = data?.can_view_money !== false

  return (
    <section className="content-card content-card--fill balans-item-detail-page">
      <div className="content-card__header content-card__header--compact">
        <Link to={backPath} className="back-link">
          ← Balansga qaytish
        </Link>
        <h1>{item ? item.name : 'Yuk tafsiloti'}</h1>
        {item && (
          <p>
            {warehouse?.name || 'Ombor'} · Zayavka #{item.zayavka_id}
            {item.zayavka_name ? ` · ${item.zayavka_name}` : ''}
          </p>
        )}
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && !item && <p className="content-message">Yuk topilmadi</p>}

      {!loading && item && (
        <div className="bid-layout">
          <div className="bid-meta">
            <MetaCell label="Model">{item.model || '—'}</MetaCell>
            <MetaCell label="Batch">{item.batch || '—'}</MetaCell>
            <MetaCell label="Miqdor">
              {item.quantity} {item.measurement_unit || ''}
            </MetaCell>
            <MetaCell label="Mavjud">
              {item.available_quantity ?? item.quantity} {item.measurement_unit || ''}
            </MetaCell>
            <MetaCell label="Status">
              {BALANCE_STATUS_LABELS[item.status] || item.status}
              {item.has_open_exception ? (
                <span className="zayavka-issue-label bid-meta__issue">Muammo</span>
              ) : null}
            </MetaCell>
            <MetaCell label="Kelgan">{formatDateTime(item.created_at)}</MetaCell>
            <MetaCell label="Ortilgan">{item.shipped_quantity ?? '—'}</MetaCell>
            <MetaCell label="Qabul">{item.accepted_quantity ?? '—'}</MetaCell>
          </div>

          <section className="bid-section">
            <h2>Tracking</h2>
            {!tracking && <p className="bid-empty">Tracking yo&apos;q</p>}
            {tracking && (
              <div className="bid-meta bid-meta--sub">
                <MetaCell label="ID">
                  <Link to={`/tracking/${tracking.id}`}>#{tracking.id}</Link>
                </MetaCell>
                <MetaCell label="Mashina">{tracking.car_number || '—'}</MetaCell>
                <MetaCell label="Sana">{formatDate(tracking.loading_date)}</MetaCell>
                <MetaCell label="Agent">{tracking.agent_name || '—'}</MetaCell>
                <MetaCell label="Ombor">{tracking.warehouse_name || '—'}</MetaCell>
              </div>
            )}
          </section>

          <section className="bid-section">
            <h2>Kirim tarixi</h2>
            {kirimHistory.length === 0 && <p className="bid-empty">Yozuv yo&apos;q</p>}
            {kirimHistory.length > 0 && (
              <div className="table-wrap">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Qachon</th>
                      <th>Kelgan</th>
                      <th>Qabul</th>
                      <th>Rad</th>
                      <th>Mashina</th>
                      <th>Kim</th>
                      <th>Izoh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kirimHistory.map((row) => (
                      <tr key={row.id}>
                        <td className="data-table__date">{formatDateTime(row.accepted_at)}</td>
                        <td>{row.received_quantity ?? row.quantity}</td>
                        <td>{row.accepted_quantity ?? row.quantity}</td>
                        <td>{row.rejected_quantity ?? 0}</td>
                        <td>{row.car_number || '—'}</td>
                        <td>{row.accepted_by || '—'}</td>
                        <td>{row.comment || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bid-section">
            <h2>Muammolar</h2>
            {exceptions.length === 0 && <p className="bid-empty">Muammo yo&apos;q</p>}
            {exceptions.length > 0 && (
              <div className="bid-exception-list">
                {exceptions.map((exception) => (
                  <article
                    key={exception.id}
                    className={`bid-exception${
                      exception.status === 'resolved' ? ' bid-exception--resolved' : ''
                    }`}
                  >
                    <strong>{getExceptionCodeLabel(exception.exception_code)}</strong>
                    <span>{exception.quantity}</span>
                    <span>{getExceptionStatusLabel(exception.status)}</span>
                    <span>{formatDateTime(exception.created_at)}</span>
                    <span className="bid-exception__note">
                      {exception.comment || '—'}
                      {exception.created_by_username ? ` · ${exception.created_by_username}` : ''}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="bid-section">
            <h2>{warehouseType === 'ichki' ? 'Transfer tarixi' : 'Ichki omborga yuklash'}</h2>
            {transfers.length === 0 && <p className="bid-empty">Transfer yo&apos;q</p>}
            {transfers.length > 0 && (
              <div className="table-wrap">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Qayerdan</th>
                      <th>Qayerga</th>
                      <th>Mashina</th>
                      <th>Sana</th>
                      <th>Ortilgan</th>
                      <th>Qabul</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transfers.map((row) => (
                      <tr key={`${row.transfer_id}-${row.created_at}`}>
                        <td>
                          <Link to={`/ombor/ichki/transfer/${row.transfer_id}`}>
                            #{row.transfer_id}
                          </Link>
                        </td>
                        <td>{row.from_warehouse_name || '—'}</td>
                        <td>{row.to_warehouse_name || '—'}</td>
                        <td>{row.car_number || '—'}</td>
                        <td>{row.loading_date || '—'}</td>
                        <td>{row.shipped_quantity}</td>
                        <td>{row.accepted_quantity}</td>
                        <td>{TRANSFER_STATUS_LABELS[row.status] || row.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bid-section bid-section--costs">
            <h2>Xarajatlar</h2>
            <div className="bid-cost-summary">
              <div className="bid-cost-summary__item">
                <span>Umumiy (USD)</span>
                <strong>{formatUsdMasked(costSummary.total_cost_usd, canViewMoney)}</strong>
              </div>
              <div className="bid-cost-summary__item">
                <span>Umumiy (CNY)</span>
                <strong>{formatCnyMasked(costSummary.total_cost_cny, canViewMoney)}</strong>
              </div>
              <div className="bid-cost-summary__item">
                <span>O&apos;rtacha donasi</span>
                <strong>
                  {canViewMoney
                    ? `${formatUsdMasked(costSummary.avg_unit_cost_usd, true)} / ${formatCnyMasked(costSummary.avg_unit_cost_cny, true)}`
                    : MONEY_MASK}
                </strong>
              </div>
              <div className="bid-cost-summary__item">
                <span>Reja miqdor</span>
                <strong>{costSummary.quantity ?? '—'}</strong>
              </div>
            </div>

            {unitCosts.length === 0 && (
              <p className="bid-empty">Batafsil xarajat yozuvlari yo&apos;q</p>
            )}
            {unitCosts.length > 0 && (
              <div className="table-wrap">
                <table className="data-table data-table--compact">
                  <thead>
                    <tr>
                      <th>Manba</th>
                      <th>Agent</th>
                      <th>Miqdor</th>
                      <th>Summa ($)</th>
                      <th>Summa (¥)</th>
                      <th>Donasi</th>
                      <th>Kg</th>
                      <th>m³</th>
                      <th>Sana</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unitCosts.map((row) => (
                      <tr key={row.id}>
                        <td>
                          {row.warehouse_transfer_id ? (
                            <Link to={`/ombor/ichki/transfer/${row.warehouse_transfer_id}`}>
                              {costSourceLabel(row)}
                            </Link>
                          ) : row.tracking_id ? (
                            <Link to={`/tracking/${row.tracking_id}`}>{costSourceLabel(row)}</Link>
                          ) : (
                            costSourceLabel(row)
                          )}
                        </td>
                        <td>{row.agent_name || '—'}</td>
                        <td>{row.shipped_quantity}</td>
                        <td>{formatUsdMasked(row.amount_usd, canViewMoney)}</td>
                        <td>{formatCnyMasked(row.amount_cny, canViewMoney)}</td>
                        <td>
                          {canViewMoney
                            ? `${formatUsdMasked(row.unit_cost, true)} / ${formatCnyMasked(row.unit_cost_cny, true)}`
                            : MONEY_MASK}
                        </td>
                        <td>{Number(row.weight_kg || 0).toFixed(1)}</td>
                        <td>{Number(row.volume_m3 || 0).toFixed(2)}</td>
                        <td className="data-table__date">{formatDateTime(row.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  )
}

export default BalansItemDetailPage
