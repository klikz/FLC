import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchZayavkaCargoDetail } from '../services/api'
import { formatDateTime, getCargoLocationLabel, getRequestErrorState } from '../utils/formatters'
import {
  getExceptionCodeLabel,
  getExceptionStatusLabel,
} from '../utils/warehouseExceptions'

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

function ExceptionCards({ exceptions }) {
  if (!exceptions?.length) {
    return <p className="content-message">Muammo yo&apos;q</p>
  }
  return (
    <div className="exception-detail-list">
      {exceptions.map((exception) => (
        <article
          key={exception.id}
          className={`exception-detail-card${
            exception.status !== 'resolved' ? '' : ' exception-detail-card--resolved'
          }`}
        >
          <div className="exception-detail-card__row">
            <span className="exception-detail-card__label">Turi</span>
            <strong>{getExceptionCodeLabel(exception.exception_code)}</strong>
          </div>
          <div className="exception-detail-card__row">
            <span className="exception-detail-card__label">Miqdor</span>
            <strong>{exception.quantity}</strong>
          </div>
          <div className="exception-detail-card__row">
            <span className="exception-detail-card__label">Status</span>
            <strong>{getExceptionStatusLabel(exception.status)}</strong>
          </div>
          <div className="exception-detail-card__row">
            <span className="exception-detail-card__label">Ombor</span>
            <span>{exception.warehouse_name || '-'}</span>
          </div>
          <div className="exception-detail-card__row">
            <span className="exception-detail-card__label">Izoh</span>
            <span>{exception.comment || '-'}</span>
          </div>
          <div className="exception-detail-card__row">
            <span className="exception-detail-card__label">Qachon</span>
            <span>{formatDateTime(exception.created_at)}</span>
          </div>
        </article>
      ))}
    </div>
  )
}

function WarehouseSection({ title, section }) {
  if (!section) {
    return (
      <section className="cargo-detail-panel">
        <h3>{title}</h3>
        <p className="content-message">Ma&apos;lumot yo&apos;q</p>
      </section>
    )
  }

  const warehouse = section.warehouse || {}
  const balance = section.balance_item
  const transfers = section.transfers || []
  const kirimHistory = section.kirim_history || []
  const exceptions = section.exceptions || []

  return (
    <section className="cargo-detail-panel">
      <div className="cargo-detail-panel__header">
        <h3>{title}</h3>
        <span className="cargo-detail-panel__badge">{warehouse.name || 'Ombor'}</span>
      </div>

      <div className="info-grid info-grid--compact">
        <article className="info-item">
          <span className="info-item__label">Ombor</span>
          <span className="info-item__value">{warehouse.name || '-'}</span>
        </article>
        {balance && (
          <>
            <article className="info-item">
              <span className="info-item__label">Balans</span>
              <span className="info-item__value">
                {formatQty(balance.quantity)} {balance.measurement_unit || ''}
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Mavjud</span>
              <span className="info-item__value">{formatQty(balance.available_quantity)}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Status</span>
              <span className="info-item__value">
                {BALANCE_STATUS_LABELS[balance.status] || balance.status}
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Kelgan</span>
              <span className="info-item__value">{formatDateTime(balance.created_at)}</span>
            </article>
          </>
        )}
      </div>

      {transfers.length > 0 && (
        <div className="cargo-detail-block">
          <h4>Transfer / haydovchi</h4>
          <div className="cargo-detail-transfer-list">
            {transfers.map((row) => (
              <article key={`${row.transfer_id}-${row.created_at}`} className="cargo-detail-transfer">
                <div className="cargo-detail-transfer__top">
                  <strong>
                    #{row.transfer_id} · {row.from_warehouse_name || '-'} →{' '}
                    {row.to_warehouse_name || '-'}
                  </strong>
                  <span>{TRANSFER_STATUS_LABELS[row.status] || row.status}</span>
                </div>
                <div className="cargo-detail-transfer__grid">
                  <span>Mashina: {row.car_number || '-'}</span>
                  <span>Haydovchi: {row.driver_name || '-'}</span>
                  <span>Sana: {row.loading_date || '-'}</span>
                  <span>
                    Ortilgan/Qabul: {formatQty(row.shipped_quantity)}/
                    {formatQty(row.accepted_quantity)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {kirimHistory.length > 0 && (
        <div className="cargo-detail-block">
          <h4>Kirim tarixi</h4>
          <div className="table-wrap">
            <table className="data-table data-table--compact">
              <thead>
                <tr>
                  <th>Qachon</th>
                  <th>Kelgan</th>
                  <th>Qabul</th>
                  <th>Rad</th>
                  <th>Qabul qilgan</th>
                </tr>
              </thead>
              <tbody>
                {kirimHistory.map((row) => (
                  <tr key={row.id}>
                    <td>{formatDateTime(row.accepted_at)}</td>
                    <td>{formatQty(row.received_quantity ?? row.quantity)}</td>
                    <td>{formatQty(row.accepted_quantity ?? row.quantity)}</td>
                    <td>{formatQty(row.rejected_quantity)}</td>
                    <td>{row.accepted_by || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="cargo-detail-block">
        <h4>Muammolar</h4>
        <ExceptionCards exceptions={exceptions} />
      </div>
    </section>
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

  return (
    <section className="content-card content-card--fill zayavka-cargo-detail-page">
      <div className="content-card__header">
        <Link to={`/zayavka/${id}`} className="back-link">
          ← Zayavkaga qaytish
        </Link>
        <h1>
          {cargo ? cargo.name : 'Yuk tafsiloti'}
          {cargo?.model ? ` · ${cargo.model}` : ''}
        </h1>
        {cargo && (
          <p>
            Zayavka #{id} · {getCargoLocationLabel(cargo.location_status)} ·{' '}
            {formatQty(cargo.quantity)} {cargo.measurement_unit || ''}
            {cargo.batch ? ` · Batch ${cargo.batch}` : ''}
            {` · ${formatQty(cargo.weight)} kg · ${formatQty(cargo.volume_m3)} m³`}
          </p>
        )}
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && (loadState === 'not-found' || (!loadState && !cargo)) && (
        <p className="content-message">Yuk topilmadi</p>
      )}
      {!loading && loadState === 'error' && (
        <p className="content-error" role="alert">
          Yuk ma&apos;lumotlarini yuklab bo&apos;lmadi
        </p>
      )}

      {!loading && cargo && (
        <div className="cargo-detail-body">
          <section className="cargo-detail-panel cargo-detail-panel--tracking">
            <h3>Ortilish (tracking)</h3>
            {!tracking && <p className="content-message">Tracking ma&apos;lumoti yo&apos;q</p>}
            {tracking && (
              <div className="info-grid info-grid--compact">
                <article className="info-item">
                  <span className="info-item__label">Tracking</span>
                  <span className="info-item__value">
                    <Link to={`/tracking/${tracking.id}`}>#{tracking.id}</Link>
                  </span>
                </article>
                <article className="info-item">
                  <span className="info-item__label">Qachon ortilgan</span>
                  <span className="info-item__value">{tracking.loading_date || '-'}</span>
                </article>
                <article className="info-item">
                  <span className="info-item__label">Mashina</span>
                  <span className="info-item__value">{tracking.car_number || '-'}</span>
                </article>
                <article className="info-item">
                  <span className="info-item__label">Agent</span>
                  <span className="info-item__value">{tracking.agent_name || '-'}</span>
                </article>
                <article className="info-item">
                  <span className="info-item__label">Yo&apos;nalish ombori</span>
                  <span className="info-item__value">{tracking.warehouse_name || '-'}</span>
                </article>
                <article className="info-item">
                  <span className="info-item__label">Ortilgan miqdor</span>
                  <span className="info-item__value">{formatQty(tracking.shipped_quantity)}</span>
                </article>
              </div>
            )}
          </section>

          <div className="cargo-detail-columns">
            <WarehouseSection title="Tashqi ombor" section={detail?.tashqi} />
            <WarehouseSection title="Ichki ombor" section={detail?.ichki} />
          </div>

          <section className="cargo-detail-panel">
            <h3>Barcha muammolar</h3>
            <ExceptionCards exceptions={detail?.exceptions || []} />
          </section>
        </div>
      )}
    </section>
  )
}

export default ZayavkaCargoDetailPage
