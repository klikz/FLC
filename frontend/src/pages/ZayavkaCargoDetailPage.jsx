import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchZayavkaCargoDetail } from '../services/api'
import { formatDateTime, getCargoLocationLabel, getRequestErrorState } from '../utils/formatters'
import { getExceptionCodeLabel, getExceptionStatusLabel } from '../utils/warehouseExceptions'
import { Badge, Banner, Card, EmptyState, InfoGrid, Page, PageHeader, Plate, Skeleton } from '../ui'

const TRANSFER_STATUS_LABELS = {
  in_transit: "Yo'lda",
  partially_received: 'Qisman qabul qilingan',
  received: 'Qabul qilingan',
}

const BALANCE_STATUS_LABELS = {
  omborda: 'Omborda',
  yolda_ichki: "Yo'lda ichki-ombor",
  chiqarilgan: 'Chiqarilgan',
}

function formatQty(value) {
  if (value == null || value === '') return '0'
  return value
}

function ExceptionTable({ exceptions }) {
  if (!exceptions?.length) return <EmptyState>Muammo yo&apos;q</EmptyState>
  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        <thead>
          <tr>
            <th>Turi</th>
            <th className="ui-num">Miqdor</th>
            <th>Status</th>
            <th>Ombor</th>
            <th>Izoh</th>
            <th>Qachon</th>
          </tr>
        </thead>
        <tbody>
          {exceptions.map((exception) => (
            <tr key={exception.id} className={exception.status !== 'resolved' ? 'is-issue' : undefined}>
              <td>{getExceptionCodeLabel(exception.exception_code)}</td>
              <td className="ui-num">{exception.quantity}</td>
              <td>
                <Badge tone={exception.status === 'resolved' ? 'success' : 'danger'}>
                  {getExceptionStatusLabel(exception.status)}
                </Badge>
              </td>
              <td>{exception.warehouse_name || '—'}</td>
              <td>{exception.comment || '—'}</td>
              <td className="ui-muted">{formatDateTime(exception.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function WarehouseSection({ title, section }) {
  if (!section) {
    return (
      <Card title={title}>
        <EmptyState>Ma&apos;lumot yo&apos;q</EmptyState>
      </Card>
    )
  }

  const warehouse = section.warehouse || {}
  const balance = section.balance_item
  const transfers = section.transfers || []
  const kirimHistory = section.kirim_history || []
  const exceptions = section.exceptions || []

  return (
    <Card title={title} actions={warehouse.name && <span className="ui-chip">{warehouse.name}</span>}>
      {balance && (
        <InfoGrid
          items={[
            { label: 'Balans', value: `${formatQty(balance.quantity)} ${balance.measurement_unit || ''}` },
            { label: 'Mavjud', value: formatQty(balance.available_quantity) },
            { label: 'Status', value: BALANCE_STATUS_LABELS[balance.status] || balance.status },
            { label: 'Kelgan', value: formatDateTime(balance.created_at) },
          ]}
        />
      )}

      {transfers.length > 0 && (
        <div className="ui-stack">
          <span className="ui-section-label">Transfer / haydovchi</span>
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Transfer</th>
                  <th>Mashina</th>
                  <th>Haydovchi</th>
                  <th>Sana</th>
                  <th className="ui-num">Ortilgan / qabul</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((row) => (
                  <tr key={`${row.transfer_id}-${row.created_at}`}>
                    <td>
                      #{row.transfer_id} · {row.from_warehouse_name || '—'} <span className="ui-arrow">→</span>{' '}
                      {row.to_warehouse_name || '—'}
                    </td>
                    <td>{row.car_number ? <Plate>{row.car_number}</Plate> : '—'}</td>
                    <td>{row.driver_name || '—'}</td>
                    <td className="ui-muted">{row.loading_date || '—'}</td>
                    <td className="ui-num">
                      {formatQty(row.shipped_quantity)} / {formatQty(row.accepted_quantity)}
                    </td>
                    <td>
                      <Badge tone={row.status === 'received' ? 'success' : 'info'}>
                        {TRANSFER_STATUS_LABELS[row.status] || row.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {kirimHistory.length > 0 && (
        <div className="ui-stack">
          <span className="ui-section-label">Kirim tarixi</span>
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Qachon</th>
                  <th className="ui-num">Kelgan</th>
                  <th className="ui-num">Qabul</th>
                  <th className="ui-num">Rad</th>
                  <th>Qabul qilgan</th>
                </tr>
              </thead>
              <tbody>
                {kirimHistory.map((row) => (
                  <tr key={row.id}>
                    <td className="ui-muted">{formatDateTime(row.accepted_at)}</td>
                    <td className="ui-num">{formatQty(row.received_quantity ?? row.quantity)}</td>
                    <td className="ui-num">{formatQty(row.accepted_quantity ?? row.quantity)}</td>
                    <td className="ui-num">{formatQty(row.rejected_quantity)}</td>
                    <td>{row.accepted_by || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {exceptions.length > 0 && (
        <div className="ui-stack">
          <span className="ui-section-label">Muammolar</span>
          <ExceptionTable exceptions={exceptions} />
        </div>
      )}
    </Card>
  )
}

function ZayavkaCargoDetailPage() {
  const { id, cargoItemId } = useParams()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadState, setLoadState] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      setDetail(null)
      setLoadState(null)
      setLoading(true)
      try {
        const response = await fetchZayavkaCargoDetail(id, cargoItemId)
        if (active) setDetail(response)
      } catch (error) {
        if (active) setLoadState(getRequestErrorState(error))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id, cargoItemId])

  const cargo = detail?.cargo_item
  const tracking = detail?.tracking
  const back = { to: `/zayavka/${id}`, label: `Zayavka #${id}` }

  return (
    <Page>
      <PageHeader
        back={back}
        title={cargo ? `${cargo.name}${cargo.model ? ` · ${cargo.model}` : ''}` : 'Yuk tafsiloti'}
        badges={cargo && <Badge tone="info">{getCargoLocationLabel(cargo.location_status)}</Badge>}
        subtitle={
          cargo &&
          `${formatQty(cargo.quantity)} ${cargo.measurement_unit || ''}${cargo.batch ? ` · Izoh ${cargo.batch}` : ''} · ${formatQty(cargo.weight)} kg · ${formatQty(cargo.volume_m3)} m³`
        }
      />

      {loading && <Skeleton rows={4} />}
      {!loading && (loadState === 'not-found' || (!loadState && !cargo)) && <EmptyState>Yuk topilmadi</EmptyState>}
      {!loading && loadState === 'error' && (
        <Banner tone="danger" role="alert">
          Yuk ma&apos;lumotlarini yuklab bo&apos;lmadi
        </Banner>
      )}

      {!loading && cargo && (
        <>
          <Card title="Ortilish (tracking)" icon="🚚">
            {!tracking ? (
              <EmptyState>Tracking ma&apos;lumoti yo&apos;q</EmptyState>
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
                  { label: 'Ortilgan sana', value: tracking.loading_date || '—' },
                  { label: 'Mashina', value: tracking.car_number ? <Plate>{tracking.car_number}</Plate> : '—' },
                  { label: 'Agent', value: tracking.agent_name || '—' },
                  { label: "Yo'nalish ombori", value: tracking.warehouse_name || '—' },
                  { label: 'Ortilgan miqdor', value: formatQty(tracking.shipped_quantity) },
                ]}
              />
            )}
          </Card>

          <div className="ui-cols-2">
            <WarehouseSection title="Tashqi ombor" section={detail?.tashqi} />
            <WarehouseSection title="Ichki ombor" section={detail?.ichki} />
          </div>

          <Card title="Barcha muammolar" icon="⚠" count={(detail?.exceptions || []).length}>
            <ExceptionTable exceptions={detail?.exceptions || []} />
          </Card>
        </>
      )}
    </Page>
  )
}

export default ZayavkaCargoDetailPage
