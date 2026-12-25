import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchWarehouseBalanceItem } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import { formatCnyMasked, formatUsdMasked, MONEY_MASK } from '../utils/money'
import { transferStatusLabel } from '../utils/transferStatus'
import { getExceptionCodeLabel, getExceptionStatusLabel } from '../utils/warehouseExceptions'
import { Badge, Card, EmptyState, InfoGrid, Page, PageHeader, Plate, Skeleton } from '../ui'

const BALANCE_STATUS_LABELS = {
  omborda: 'Omborda',
  yolda_ichki: "Yo'lda ichki-ombor",
  chiqarilgan: 'Chiqarilgan',
}

function costSource(row) {
  if (row.warehouse_transfer_id) {
    return (
      <Link to={`/ombor/ichki/transfer/${row.warehouse_transfer_id}`} className="ui-link">
        Transfer #{row.warehouse_transfer_id}
      </Link>
    )
  }
  if (row.tracking_id) {
    return (
      <Link to={`/tracking/${row.tracking_id}`} className="ui-link">
        Tracking #{row.tracking_id}
      </Link>
    )
  }
  return '—'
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
  const unit = item?.measurement_unit || ''

  return (
    <Page>
      <PageHeader
        back={{ to: backPath, label: 'Balans' }}
        title={item ? `${item.name}${item.model ? ` · ${item.model}` : ''}` : 'Yuk tafsiloti'}
        badges={
          item && (
            <>
              <Badge tone={item.status === 'omborda' ? 'success' : 'violet'}>
                {BALANCE_STATUS_LABELS[item.status] || item.status}
              </Badge>
              {item.has_open_exception && <Badge tone="danger">Muammo</Badge>}
            </>
          )
        }
        subtitle={
          item &&
          `${warehouse?.name || 'Ombor'} · Zayavka #${item.zayavka_id}${item.zayavka_name ? ` · ${item.zayavka_name}` : ''}`
        }
      />

      {loading && <Skeleton rows={5} />}
      {!loading && !item && <EmptyState>Yuk topilmadi</EmptyState>}

      {!loading && item && (
        <>
          <InfoGrid
            items={[
              { label: 'Izoh', value: item.batch || '—' },
              { label: 'Miqdor', value: `${item.quantity} ${unit}` },
              { label: 'Mavjud', value: `${item.available_quantity ?? item.quantity} ${unit}` },
              { label: 'Ortilgan', value: item.shipped_quantity ?? '—' },
              { label: 'Qabul', value: item.accepted_quantity ?? '—' },
              { label: 'Kelgan', value: formatDateTime(item.created_at) },
              { label: 'Umumiy tan narx', value: canViewMoney ? `${formatUsdMasked(costSummary.total_cost_usd, true)} / ${formatCnyMasked(costSummary.total_cost_cny, true)}` : MONEY_MASK },
              {
                label: "O'rtacha donasi",
                value: canViewMoney
                  ? `${formatUsdMasked(costSummary.avg_unit_cost_usd, true)} / ${formatCnyMasked(costSummary.avg_unit_cost_cny, true)}`
                  : MONEY_MASK,
              },
            ]}
          />

          <div className="ui-cols-2">
            <Card title="Tracking" icon="🚚">
              {!tracking ? (
                <EmptyState>Tracking yo&apos;q</EmptyState>
              ) : (
                <InfoGrid
                  items={[
                    {
                      label: 'Tracking',
                      value: (
                        <Link to={`/tracking/${tracking.id}`} className="ui-link">
                          #{tracking.id}
                        </Link>
                      ),
                    },
                    { label: 'Mashina', value: tracking.car_number ? <Plate>{tracking.car_number}</Plate> : '—' },
                    { label: 'Sana', value: tracking.loading_date || '—' },
                    { label: 'Agent', value: tracking.agent_name || '—' },
                    { label: 'Ombor', value: tracking.warehouse_name || '—' },
                  ]}
                />
              )}
            </Card>

            <Card title="Muammolar" icon="⚠" count={exceptions.length}>
              {exceptions.length === 0 ? (
                <EmptyState>Muammo yo&apos;q</EmptyState>
              ) : (
                <div className="ui-table-wrap">
                  <table className="ui-table">
                    <thead>
                      <tr>
                        <th>Turi</th>
                        <th className="ui-num">Miqdor</th>
                        <th>Status</th>
                        <th>Izoh</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exceptions.map((exception) => (
                        <tr key={exception.id} className={exception.status !== 'resolved' ? 'is-issue' : undefined}>
                          <td>
                            <div className="ui-cell">
                              <strong>{getExceptionCodeLabel(exception.exception_code)}</strong>
                              <small>{formatDateTime(exception.created_at)}</small>
                            </div>
                          </td>
                          <td className="ui-num">{exception.quantity}</td>
                          <td>
                            <Badge tone={exception.status === 'resolved' ? 'success' : 'danger'}>
                              {getExceptionStatusLabel(exception.status)}
                            </Badge>
                          </td>
                          <td>
                            {exception.comment || '—'}
                            {exception.created_by_username && <span className="ui-muted"> · {exception.created_by_username}</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>

          <Card title="Kirim tarixi" icon="📥" count={kirimHistory.length}>
            {kirimHistory.length === 0 ? (
              <EmptyState>Yozuv yo&apos;q</EmptyState>
            ) : (
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Qachon</th>
                      <th className="ui-num">Kelgan</th>
                      <th className="ui-num">Qabul</th>
                      <th className="ui-num">Rad</th>
                      <th>Mashina</th>
                      <th>Kim</th>
                      <th>Izoh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kirimHistory.map((row) => (
                      <tr key={row.id}>
                        <td className="ui-muted">{formatDateTime(row.accepted_at)}</td>
                        <td className="ui-num">{row.received_quantity ?? row.quantity}</td>
                        <td className="ui-num">{row.accepted_quantity ?? row.quantity}</td>
                        <td className="ui-num">{row.rejected_quantity ?? 0}</td>
                        <td>{row.car_number ? <Plate>{row.car_number}</Plate> : '—'}</td>
                        <td>{row.accepted_by || '—'}</td>
                        <td>{row.comment || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card
            title={warehouseType === 'ichki' ? 'Transfer tarixi' : 'Ichki omborga yuklash'}
            icon="🔁"
            count={transfers.length}
          >
            {transfers.length === 0 ? (
              <EmptyState>Transfer yo&apos;q</EmptyState>
            ) : (
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Transfer</th>
                      <th>Yo&apos;nalish</th>
                      <th>Mashina</th>
                      <th>Sana</th>
                      <th className="ui-num">Ortilgan / qabul</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transfers.map((row) => (
                      <tr key={`${row.transfer_id}-${row.created_at}`}>
                        <td>
                          <Link to={`/ombor/ichki/transfer/${row.transfer_id}`} className="ui-link">
                            #{row.transfer_id}
                          </Link>
                        </td>
                        <td>
                          {row.from_warehouse_name || '—'} <span className="ui-arrow">→</span> {row.to_warehouse_name || '—'}
                        </td>
                        <td>{row.car_number ? <Plate>{row.car_number}</Plate> : '—'}</td>
                        <td className="ui-muted">{row.loading_date || '—'}</td>
                        <td className="ui-num">
                          {row.shipped_quantity} / {row.accepted_quantity}
                        </td>
                        <td>
                          <Badge tone={row.status === 'received' ? 'success' : 'info'}>{transferStatusLabel(row.status)}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Xarajat yozuvlari" icon="💵" count={unitCosts.length} actions={<span className="ui-muted ui-text-sm">Reja miqdor: {costSummary.quantity ?? '—'}</span>}>
            {unitCosts.length === 0 ? (
              <EmptyState>Batafsil xarajat yozuvlari yo&apos;q</EmptyState>
            ) : (
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Manba</th>
                      <th>Agent</th>
                      <th className="ui-num">Miqdor</th>
                      <th className="ui-num">Summa</th>
                      <th className="ui-num">Donasi</th>
                      <th className="ui-num">kg · m³</th>
                      <th>Sana</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unitCosts.map((row) => (
                      <tr key={row.id}>
                        <td>{costSource(row)}</td>
                        <td>{row.agent_name || '—'}</td>
                        <td className="ui-num">{row.shipped_quantity}</td>
                        <td className="ui-num">
                          {formatUsdMasked(row.amount_usd, canViewMoney)} / {formatCnyMasked(row.amount_cny, canViewMoney)}
                        </td>
                        <td className="ui-num">
                          {canViewMoney
                            ? `${formatUsdMasked(row.unit_cost, true)} / ${formatCnyMasked(row.unit_cost_cny, true)}`
                            : MONEY_MASK}
                        </td>
                        <td className="ui-num">
                          {Number(row.weight_kg || 0).toFixed(1)} · {Number(row.volume_m3 || 0).toFixed(2)}
                        </td>
                        <td className="ui-muted">{formatDateTime(row.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </Page>
  )
}

export default BalansItemDetailPage
