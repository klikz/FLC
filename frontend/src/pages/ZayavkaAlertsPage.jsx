import { useEffect, useState } from 'react'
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
import { getExceptionCodeLabel, getExceptionStatusLabel } from '../utils/warehouseExceptions'
import { Badge, Card, EmptyState, Page, PageHeader, Plate, Segmented, Skeleton, Stat, Stats } from '../ui'

const OVERDUE_TYPES = {
  overdue_loading: { label: 'Ortilish muddati', tone: 'warn' },
  overdue_tracking: { label: 'Tashqi kirim', tone: 'info' },
  overdue_transfer: { label: 'Ichki transfer', tone: 'violet' },
}

function getTransferStatusLabel(status) {
  if (status === 'in_transit') return "Yo'lda"
  if (status === 'partially_received') return 'Qisman qabul'
  if (status === 'received') return 'Qabul qilingan'
  return status || '—'
}

const EMPTY_DATA = {
  summary: { overdue_total: 0, open_exceptions_total: 0, total: 0 },
  overdue_arrivals: [],
  open_exceptions: [],
}

function ZayavkaAlertsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState(ALERT_FILTERS.ALL)

  useEffect(() => {
    let active = true
    fetchZayavkaAlerts()
      .then((response) => active && setData(response))
      .catch(() => active && setData(EMPTY_DATA))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const summary = data?.summary || EMPTY_DATA.summary
  const overdueArrivals = data?.overdue_arrivals || []
  const openExceptions = data?.open_exceptions || []
  const showOverdue = shouldShowOverdueSection(filter)
  const showExceptions = shouldShowExceptionsSection(filter)
  const emptyMessage = getEmptyAlertMessage({
    filter,
    summary,
    overdueCount: overdueArrivals.length,
    exceptionCount: openExceptions.length,
    loading,
  })

  return (
    <Page>
      <PageHeader
        title="Zayavka alertlari"
        subtitle="Kechikkan ortilish va yetib borishlar, yopilmagan ombor muammolari"
        actions={
          <Segmented
            label="Alert filtrlari"
            value={filter}
            onChange={setFilter}
            options={[
              { value: ALERT_FILTERS.ALL, label: 'Barchasi', count: summary.total },
              { value: ALERT_FILTERS.OVERDUE, label: 'Kechikkan', count: summary.overdue_total },
              { value: ALERT_FILTERS.EXCEPTIONS, label: 'Muammolar', count: summary.open_exceptions_total },
            ]}
          />
        }
      />

      <Stats>
        <Stat label="Kechikkan muddatlar" value={summary.overdue_total} tone={summary.overdue_total ? 'warn' : undefined} />
        <Stat label="Ochiq muammolar" value={summary.open_exceptions_total} tone={summary.open_exceptions_total ? 'danger' : undefined} />
        <Stat label="Jami alertlar" value={summary.total} />
      </Stats>

      {loading && <Skeleton rows={4} />}
      {!loading && emptyMessage && <EmptyState>{emptyMessage}</EmptyState>}

      {!loading && showOverdue && overdueArrivals.length > 0 && (
        <Card title="Kechikkan muddatlar" icon="⏰" count={overdueArrivals.length}>
          <div className="ui-table-wrap">
            <table className="ui-table">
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
                  <th className="ui-col-actions" />
                </tr>
              </thead>
              <tbody>
                {overdueArrivals.map((item) => {
                  const action = getOverdueActionLink(item)
                  const type = OVERDUE_TYPES[item.type] || { label: item.type || '—' }
                  const warehouseLabel =
                    item.type === 'overdue_transfer'
                      ? `${item.from_warehouse_name || '—'} → ${item.warehouse_name || '—'}`
                      : item.warehouse_name || '—'
                  const deadline =
                    item.type === 'overdue_loading'
                      ? item.cargo_ready_at || item.expected_arrival_date || '—'
                      : item.expected_arrival_date || '—'
                  const status =
                    item.type === 'overdue_loading'
                      ? item.status_name || item.status || 'Ortilmagan'
                      : item.type === 'overdue_transfer'
                        ? getTransferStatusLabel(item.status)
                        : 'Qabul kutilmoqda'
                  return (
                    <tr key={`${item.type}-${item.entity_id}`} className="is-late">
                      <td>
                        <Badge tone={type.tone}>{type.label}</Badge>
                      </td>
                      <td>
                        <Link to={`/zayavka/${item.zayavka_id}`} className="ui-link ui-link--plain">
                          #{item.zayavka_id} {item.zayavka_name || ''}
                        </Link>
                      </td>
                      <td>{item.agent_name || '—'}</td>
                      <td>{item.car_number ? <Plate>{item.car_number}</Plate> : '—'}</td>
                      <td>{warehouseLabel}</td>
                      <td className="ui-muted">{deadline}</td>
                      <td>
                        <Badge tone="danger">+{item.days_overdue} kun</Badge>
                      </td>
                      <td>{status}</td>
                      <td className="ui-col-actions">
                        <Link to={action.href} className="ui-link">
                          {action.label}
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {!loading && showExceptions && openExceptions.length > 0 && (
        <Card title="Ochiq muammolar" icon="⚠" count={openExceptions.length}>
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Zayavka</th>
                  <th>Yuk</th>
                  <th>Agent</th>
                  <th>Mashina</th>
                  <th>Ombor</th>
                  <th>Muammo</th>
                  <th className="ui-num">Miqdor</th>
                  <th>Status</th>
                  <th>Vaqt</th>
                  <th className="ui-col-actions" />
                </tr>
              </thead>
              <tbody>
                {openExceptions.map((item) => {
                  const warehouseLink = getExceptionWarehouseLink(item.warehouse_type, {
                    warehouseId: item.warehouse_id,
                    exceptionId: item.id,
                  })
                  const cargoLink = `/zayavka/${item.zayavka_id}/cargo/${item.cargo_item_id}`
                  return (
                    <tr key={`exception-${item.id}`} className="is-issue">
                      <td>
                        <Link to={`/zayavka/${item.zayavka_id}`} className="ui-link ui-link--plain">
                          #{item.zayavka_id} {item.zayavka_name || ''}
                        </Link>
                      </td>
                      <td>
                        <Link to={cargoLink} className="ui-link ui-link--plain">
                          {item.cargo_name || `#${item.cargo_item_id}`}
                        </Link>
                      </td>
                      <td>{item.agent_name || '—'}</td>
                      <td>{item.car_number ? <Plate>{item.car_number}</Plate> : '—'}</td>
                      <td>{item.warehouse_name || '—'}</td>
                      <td>
                        <Badge tone="danger">{getExceptionCodeLabel(item.exception_code)}</Badge>
                      </td>
                      <td className="ui-num">{item.quantity}</td>
                      <td>
                        <Badge>{getExceptionStatusLabel(item.status)}</Badge>
                      </td>
                      <td className="ui-muted">{formatDateTime(item.created_at)}</td>
                      <td className="ui-col-actions">
                        <div className="ui-row">
                          <Link to={cargoLink} className="ui-link">
                            Yuk
                          </Link>
                          <Link to={warehouseLink} className="ui-link">
                            Muammolar
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </Page>
  )
}

export default ZayavkaAlertsPage
