import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchZayavkaAlerts } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import {
  ALERT_FILTERS,
  getEmptyAlertMessage,
  getExceptionWarehouseLink,
  getOverdueActionLink,
  shouldShowExceptionsSection,
  shouldShowOverdueSection,
} from '../utils/zayavkaAlerts'
import {
  getExceptionCodeLabel,
  getExceptionStatusLabel,
} from '../utils/warehouseExceptions'

function getOverdueTypeLabel(type) {
  if (type === 'overdue_loading') return 'Ortilish muddati'
  if (type === 'overdue_tracking') return 'Tashqi kirim'
  if (type === 'overdue_transfer') return 'Ichki transfer'
  return type || '-'
}

function getTransferStatusLabel(status) {
  if (status === 'in_transit') return 'Yo\'lda'
  if (status === 'partially_received') return 'Qisman qabul'
  if (status === 'received') return 'Qabul qilingan'
  return status || '-'
}

function ZayavkaAlertsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState(ALERT_FILTERS.ALL)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const response = await fetchZayavkaAlerts()
        if (active) {
          setData(response)
        }
      } catch {
        if (active) {
          setData({
            summary: { overdue_total: 0, open_exceptions_total: 0, total: 0 },
            overdue_arrivals: [],
            open_exceptions: [],
          })
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const summary = data?.summary || {
    overdue_total: 0,
    open_exceptions_total: 0,
    total: 0,
  }
  const overdueArrivals = data?.overdue_arrivals || []
  const openExceptions = data?.open_exceptions || []

  const showOverdue = shouldShowOverdueSection(filter)
  const showExceptions = shouldShowExceptionsSection(filter)

  const emptyMessage = useMemo(
    () =>
      getEmptyAlertMessage({
        filter,
        summary,
        overdueCount: overdueArrivals.length,
        exceptionCount: openExceptions.length,
        loading,
      }),
    [filter, loading, openExceptions.length, overdueArrivals.length, summary.total],
  )

  return (
    <section className="content-card content-card--fill zayavka-alerts-page">
      <div className="content-card__header">
        <h1>Zayavka Alerts</h1>
        <p>Kechikkan ortilishlar, yetib borishlar va yopilmagan ombor muammolari</p>
      </div>

      <div className="alerts-summary">
        <article className="alerts-summary__card alerts-summary__card--overdue">
          <span className="alerts-summary__label">Kechikkan muddatlar</span>
          <strong className="alerts-summary__value">{summary.overdue_total}</strong>
        </article>
        <article className="alerts-summary__card alerts-summary__card--exception">
          <span className="alerts-summary__label">Ochiq muammolar</span>
          <strong className="alerts-summary__value">{summary.open_exceptions_total}</strong>
        </article>
        <article className="alerts-summary__card alerts-summary__card--total">
          <span className="alerts-summary__label">Jami alertlar</span>
          <strong className="alerts-summary__value">{summary.total}</strong>
        </article>
      </div>

      <div className="alerts-filter-pills" role="tablist" aria-label="Alert filtrlari">
        <button
          type="button"
          role="tab"
          aria-selected={filter === ALERT_FILTERS.ALL}
          className={`alerts-filter-pills__pill ${filter === ALERT_FILTERS.ALL ? 'is-active' : ''}`}
          onClick={() => setFilter(ALERT_FILTERS.ALL)}
        >
          Barchasi
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === ALERT_FILTERS.OVERDUE}
          className={`alerts-filter-pills__pill ${filter === ALERT_FILTERS.OVERDUE ? 'is-active' : ''}`}
          onClick={() => setFilter(ALERT_FILTERS.OVERDUE)}
        >
          Kechikkan muddat
          {summary.overdue_total > 0 && (
            <span className="alerts-filter-pills__count">{summary.overdue_total}</span>
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === ALERT_FILTERS.EXCEPTIONS}
          className={`alerts-filter-pills__pill ${filter === ALERT_FILTERS.EXCEPTIONS ? 'is-active' : ''}`}
          onClick={() => setFilter(ALERT_FILTERS.EXCEPTIONS)}
        >
          Ochiq muammolar
          {summary.open_exceptions_total > 0 && (
            <span className="alerts-filter-pills__count">{summary.open_exceptions_total}</span>
          )}
        </button>
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && emptyMessage && <p className="content-message">{emptyMessage}</p>}

      {!loading && showOverdue && overdueArrivals.length > 0 && (
        <div className="zayavka-detail__section">
          <h2>Kechikkan muddatlar</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tur</th>
                  <th>Zayavka</th>
                  <th>Agent</th>
                  <th>Mashina</th>
                  <th>Ombor</th>
                  <th>Muddat</th>
                  <th>Kechikish</th>
                  <th>Holat</th>
                  <th>Amal</th>
                </tr>
              </thead>
              <tbody>
                {overdueArrivals.map((item) => {
                  const action = getOverdueActionLink(item)
                  const warehouseLabel =
                    item.type === 'overdue_transfer'
                      ? `${item.from_warehouse_name || '-'} → ${item.warehouse_name || '-'}`
                      : item.warehouse_name || '-'
                  const deadlineLabel =
                    item.type === 'overdue_loading'
                      ? item.cargo_ready_at || item.expected_arrival_date || '-'
                      : item.expected_arrival_date || '-'
                  const statusLabel =
                    item.type === 'overdue_loading'
                      ? item.status_name || item.status || 'Ortilmagan'
                      : item.type === 'overdue_transfer'
                        ? getTransferStatusLabel(item.status)
                        : 'Qabul kutilmoqda'
                  return (
                    <tr key={`${item.type}-${item.entity_id}`} className="data-table__row--exception">
                      <td>
                        <span
                          className={`alert-badge ${
                            item.type === 'overdue_loading'
                              ? 'alert-badge--loading'
                              : item.type === 'overdue_tracking'
                                ? 'alert-badge--tracking'
                                : 'alert-badge--transfer'
                          }`}
                        >
                          {getOverdueTypeLabel(item.type)}
                        </span>
                      </td>
                      <td>
                        <Link to={`/zayavka/${item.zayavka_id}`}>
                          #{item.zayavka_id} {item.zayavka_name || ''}
                        </Link>
                      </td>
                      <td>{item.agent_name || '-'}</td>
                      <td>{item.car_number || '-'}</td>
                      <td>{warehouseLabel}</td>
                      <td className="data-table__date">{deadlineLabel}</td>
                      <td>
                        <span className="alert-badge alert-badge--overdue">
                          +{item.days_overdue} kun
                        </span>
                      </td>
                      <td>{statusLabel}</td>
                      <td>
                        <Link to={action.href} className="table-action-link">
                          {action.label}
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && showExceptions && openExceptions.length > 0 && (
        <div className="zayavka-detail__section">
          <h2>Ochiq muammolar</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Zayavka</th>
                  <th>Yuk</th>
                  <th>Agent</th>
                  <th>Mashina</th>
                  <th>Ombor</th>
                  <th>Muammo</th>
                  <th>Miqdor</th>
                  <th>Status</th>
                  <th>Vaqt</th>
                  <th>Amal</th>
                </tr>
              </thead>
              <tbody>
                {openExceptions.map((item) => {
                  const warehouseLink = getExceptionWarehouseLink(item.warehouse_type, {
                    warehouseId: item.warehouse_id,
                    exceptionId: item.id,
                  })
                  return (
                    <tr key={`exception-${item.id}`} className="data-table__row--exception">
                      <td>
                        <Link to={`/zayavka/${item.zayavka_id}`}>
                          #{item.zayavka_id} {item.zayavka_name || ''}
                        </Link>
                      </td>
                      <td>
                        <Link to={`/zayavka/${item.zayavka_id}/cargo/${item.cargo_item_id}`}>
                          {item.cargo_name || `#${item.cargo_item_id}`}
                        </Link>
                      </td>
                      <td>{item.agent_name || '-'}</td>
                      <td>{item.car_number || '-'}</td>
                      <td>{item.warehouse_name || '-'}</td>
                      <td>
                        <Link to={warehouseLink} className="alert-badge alert-badge--exception">
                          {getExceptionCodeLabel(item.exception_code)}
                        </Link>
                      </td>
                      <td>{item.quantity}</td>
                      <td>
                        <span className="status-badge status-badge--muted">
                          {getExceptionStatusLabel(item.status)}
                        </span>
                      </td>
                      <td className="data-table__date">{formatDateTime(item.created_at)}</td>
                      <td className="alerts-actions">
                        <Link
                          to={`/zayavka/${item.zayavka_id}/cargo/${item.cargo_item_id}`}
                          className="table-action-link"
                        >
                          Yuk
                        </Link>
                        <Link to={warehouseLink} className="table-action-link">
                          Muammolar
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

export default ZayavkaAlertsPage
