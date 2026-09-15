import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchZayavka } from '../services/api'
import { formatDate, formatDateTime, getCargoLocationLabel, getRequestErrorState } from '../utils/formatters'
import { formatExceptionCodes } from '../utils/warehouseExceptions'
import { formatStatusProgress } from '../utils/zayavkaStatus'

function ZayavkaDetailPage() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadState, setLoadState] = useState(null)

  useEffect(() => {
    let active = true

    async function load() {
      setData(null)
      setLoadState(null)
      setLoading(true)
      try {
        const response = await fetchZayavka(id)
        if (active) {
          setData(response)
        }
      } catch (error) {
        if (active) {
          setLoadState(getRequestErrorState(error))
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
  }, [id])

  const zayavka = data?.zayavka
  const cargoItems = data?.cargo_items || []
  const totalDocuments = useMemo(
    () =>
      Object.values(data?.files || {}).reduce(
        (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
        0,
      ),
    [data?.files],
  )

  return (
    <section className="content-card content-card--fill zayavka-detail-page">
      <div className="content-card__header">
        <Link to="/zayavka/royhat" className="back-link">
          ← Zayavkalar ro&apos;yxatiga qaytish
        </Link>
        <h1>Zayavka ma&apos;lumotlari</h1>
        {zayavka && <p>ID: {zayavka.id}</p>}
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && (loadState === 'not-found' || (!loadState && !zayavka)) && (
        <p className="content-message">Zayavka topilmadi</p>
      )}
      {!loading && loadState === 'error' && (
        <p className="content-error" role="alert">
          Zayavka ma&apos;lumotlarini yuklab bo&apos;lmadi
        </p>
      )}

      {!loading && zayavka && (
        <div className="zayavka-detail">
          <div className="info-grid">
            <article className="info-item">
              <span className="info-item__label">Umumiy nomi</span>
              <span className="info-item__value">{zayavka.general_name || '-'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Turi</span>
              <span className="info-item__value">{zayavka.type}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Yetkazib beruvchi</span>
              <span className="info-item__value">{zayavka.supplier_name || '-'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Qabul qiluvchi</span>
              <span className="info-item__value">{zayavka.receiver_name || '-'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Ortilish regioni</span>
              <span className="info-item__value">{zayavka.region_name || '-'}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Soni</span>
              <span className="info-item__value">{zayavka.quantity}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Og&apos;irligi</span>
              <span className="info-item__value">{zayavka.weight}</span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Hajm (m³)</span>
              <span className="info-item__value">
                {zayavka.volume_m3?.toFixed?.(4) ?? zayavka.volume_m3}
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Yuk tayyor bo&apos;lish sanasi</span>
              <span className="info-item__value">
                {zayavka.cargo_ready_at ? formatDate(zayavka.cargo_ready_at) : '-'}
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Status</span>
              <span className="info-item__value">
                <span
                  className="status-badge"
                  style={{ backgroundColor: zayavka.status_color || '#9a9a9a' }}
                >
                  {zayavka.status_name || zayavka.status || '-'}
                  {(() => {
                    const progress = formatStatusProgress(zayavka)
                    return progress ? ` ${progress}` : ''
                  })()}
                </span>
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Yuk ortilish sanasi</span>
              <span className="info-item__value info-item__value--stack">
                <span>Boshlangan: {zayavka.loading_started_at || '-'}</span>
                <span>To&apos;liq ortilgan: {zayavka.loading_completed_at || '-'}</span>
              </span>
            </article>
            <article className="info-item">
              <span className="info-item__label">Yaratilgan</span>
              <span className="info-item__value">
                {formatDateTime(zayavka.created_at)}
              </span>
            </article>
          </div>

          <div className="zayavka-detail__section">
            <h2>Hujjatlar to&apos;plami</h2>
            <p className="content-message">Yuklangan hujjatlar soni: {totalDocuments}</p>
            <Link to={`/zayavka/${id}/hujjatlar`} className="primary-button">
              Hujjatlar sahifasiga o&apos;tish
            </Link>
          </div>

          <div className="zayavka-detail__section">
            <h2>Ortiladigan yuk ma&apos;lumotlari</h2>
            <p className="content-message">Yuk nomini bosing — to&apos;liq ma&apos;lumot ochiladi</p>
            {cargoItems.length === 0 && <p className="content-message">Yuk ma&apos;lumotlari yo&apos;q</p>}
            {cargoItems.length > 0 && (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nomi</th>
                      <th>Model</th>
                      <th>Soni</th>
                      <th>Og&apos;irligi (kg)</th>
                      <th>Hajmi (m³)</th>
                      <th>O&apos;lchov birligi</th>
                      <th>Batch</th>
                      <th>Holat</th>
                      <th>Tashqi ombor</th>
                      <th>Ichki ombor</th>
                      <th>Mashina</th>
                      <th>Ortilish sanasi</th>
                      <th>Muammo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cargoItems.map((item) => (
                      <tr
                        key={item.id}
                        className={[
                          item.has_open_exception
                            ? 'data-table__row--exception'
                            : item.location_status === 'ichki_omborda' ||
                                item.location_status === 'tashqi_omborda' ||
                                item.loaded_tracking_id
                              ? 'data-table__row--loaded'
                              : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <td>
                          <Link to={`/zayavka/${id}/cargo/${item.id}`}>{item.name}</Link>
                        </td>
                        <td>{item.model}</td>
                        <td>{item.quantity}</td>
                        <td>{item.weight ?? 0}</td>
                        <td>{item.volume_m3 ?? 0}</td>
                        <td>{item.measurement_unit || '-'}</td>
                        <td>{item.batch}</td>
                        <td>
                          <span className="status-badge status-badge--muted">
                            {getCargoLocationLabel(item.location_status)}
                          </span>
                        </td>
                        <td>
                          <div>{item.tashqi_warehouse_name || '-'}</div>
                          <div className="cargo-qty-ratio">
                            {item.tashqi_required_quantity ?? item.quantity}/
                            {item.tashqi_actual_quantity ?? 0}
                          </div>
                        </td>
                        <td>
                          <div>{item.ichki_warehouse_name || '-'}</div>
                          <div className="cargo-qty-ratio">
                            {item.ichki_required_quantity ?? 0}/{item.ichki_actual_quantity ?? 0}
                          </div>
                        </td>
                        <td>
                          {item.loaded_tracking_id ? (
                            <Link
                              to={`/tracking/${item.loaded_tracking_id}`}
                              onClick={(event) => event.stopPropagation()}
                            >
                              {item.car_number || `#${item.loaded_tracking_id}`}
                            </Link>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>{item.loading_date || '-'}</td>
                        <td>
                          {item.has_open_exception ? (
                            <span className="zayavka-issue-label">
                              {formatExceptionCodes(item.open_exception_codes) || 'Muammo'}
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default ZayavkaDetailPage
