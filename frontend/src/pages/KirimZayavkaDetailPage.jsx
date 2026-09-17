import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/Modal'
import { acceptWarehouseKirim, fetchChinaTruckSettings, fetchWarehouseZayavkaKirim } from '../services/api'
import { buildKirimAcceptPayload, validateKirimAcceptPayload } from '../utils/kirimAccept'
import { formatCnyApproxMasked, MONEY_MASK } from '../utils/money'
import { EXCEPTION_CODES } from '../utils/warehouseExceptions'

function KirimZayavkaDetailPage() {
  const { warehouseId, zayavkaId } = useParams()
  const navigate = useNavigate()
  const { canViewWarehouseCosts } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [acceptingId, setAcceptingId] = useState(null)
  const [showVolumeDialog, setShowVolumeDialog] = useState(false)
  const [acceptDialog, setAcceptDialog] = useState(null)
  const [acceptValidationError, setAcceptValidationError] = useState('')
  const [usdCnyRate, setUsdCnyRate] = useState(7.2)
  const loadRequestIdRef = useRef(0)
  const contextKeyRef = useRef('')
  const mountedRef = useRef(true)
  contextKeyRef.current = `${warehouseId}:${zayavkaId}`

  useEffect(() => {
    mountedRef.current = true
    fetchChinaTruckSettings()
      .then((settings) => {
        if (mountedRef.current && Number(settings?.usd_cny_rate) > 0) {
          setUsdCnyRate(Number(settings.usd_cny_rate))
        }
      })
      .catch(() => {})
    return () => {
      mountedRef.current = false
    }
  }, [])

  const load = useCallback(async () => {
    const requestId = ++loadRequestIdRef.current
    setData(null)
    setLoading(true)
    try {
      const response = await fetchWarehouseZayavkaKirim(warehouseId, zayavkaId)
      if (requestId === loadRequestIdRef.current) setData(response)
      return requestId === loadRequestIdRef.current ? response : null
    } catch {
      if (requestId === loadRequestIdRef.current) setData(null)
      return null
    } finally {
      if (requestId === loadRequestIdRef.current) setLoading(false)
    }
  }, [warehouseId, zayavkaId])

  useEffect(() => {
    load()
    return () => {
      loadRequestIdRef.current += 1
    }
  }, [load])

  const warehouse = data?.warehouse
  const zayavka = data?.zayavka
  const cargoItems = data?.cargo_items || []

  const openAcceptDialog = (item) => {
    const remaining = item.remaining_quantity ?? item.shipped_quantity ?? item.quantity
    setAcceptDialog({
      item,
      received_quantity: remaining,
      accepted_quantity: remaining,
      rejected_quantity: 0,
      amount_usd: '',
      usd_cny_rate: usdCnyRate,
      exception_code: 'damaged',
      comment: '',
    })
    setAcceptValidationError('')
  }

  const updateAcceptField = (field, value) => {
    setAcceptDialog((current) => {
      if (!current) {
        return current
      }
      const next = { ...current, [field]: value }
      if (field === 'received_quantity' || field === 'accepted_quantity') {
        const received = Number(field === 'received_quantity' ? value : next.received_quantity) || 0
        const accepted = Number(field === 'accepted_quantity' ? value : next.accepted_quantity) || 0
        next.rejected_quantity = Math.max(received - accepted, 0)
      }
      if (field === 'rejected_quantity') {
        const received = Number(next.received_quantity) || 0
        const rejected = Number(value) || 0
        next.accepted_quantity = Math.max(received - rejected, 0)
      }
      return next
    })
  }

  const handleAccept = async () => {
    if (!acceptDialog) {
      return
    }
    const { item } = acceptDialog
    const payload = buildKirimAcceptPayload(acceptDialog)
    if (!canViewWarehouseCosts) {
      payload.amount_usd = 0
    }
    const validationError = canViewWarehouseCosts
      ? validateKirimAcceptPayload(payload)
      : ''
    if (validationError) {
      setAcceptValidationError(validationError)
      return
    }
    setAcceptValidationError('')
    const contextKey = contextKeyRef.current
    setAcceptingId(item.id)
    try {
      await acceptWarehouseKirim(warehouseId, {
        cargo_item_id: item.id,
        ...payload,
      })
      if (!mountedRef.current || contextKey !== contextKeyRef.current) return
      setAcceptDialog(null)
      const response = await load()
      if (!response || !mountedRef.current || contextKey !== contextKeyRef.current) return
      const hasPending = (response.cargo_items || []).some((row) => !row.is_complete)
      if (!hasPending) {
        navigate(`/ombor/kirim-yaratish?warehouse_id=${warehouseId}`)
      }
    } catch {
      // toast interceptor shows backend error
    } finally {
      if (mountedRef.current && contextKey === contextKeyRef.current) setAcceptingId(null)
    }
  }

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header">
        <Link
          to={`/ombor/kirim-yaratish?warehouse_id=${warehouseId}`}
          className="back-link"
        >
          ← Kirim yaratish sahifasiga qaytish
        </Link>
        <h1>Kirim — zayavka ma&apos;lumotlari</h1>
        {warehouse && <p>Ombor: {warehouse.name}</p>}
        {warehouse && (
          <p>Balans: {warehouse.balance_item_count || 0} ta yuk</p>
        )}
        {zayavka && <p>Zayavka ID: {zayavka.id}</p>}
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}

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
              <button
                type="button"
                className="info-item__value info-item__value-button"
                onClick={() => setShowVolumeDialog(true)}
              >
                {zayavka.volume_m3?.toFixed?.(4) ?? zayavka.volume_m3}
              </button>
            </article>
            <article className="info-item">
              <span className="info-item__label">Status</span>
              <span className="info-item__value">
                <span
                  className="status-badge"
                  style={{ backgroundColor: zayavka.status_color || '#9a9a9a' }}
                >
                  {zayavka.status_name || zayavka.status || '-'}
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
          </div>

          <div className="zayavka-detail__section">
            <h2>Omborga kirim qilinadigan yuklar</h2>
            {cargoItems.length === 0 && (
              <p className="content-message">Yuk ma&apos;lumotlari yo&apos;q</p>
            )}
            {cargoItems.length > 0 && (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nomi</th>
                      <th>Reja</th>
                      <th>Ortilgan</th>
                      <th>Qabul</th>
                      <th>Rad</th>
                      <th>Qolgan</th>
                      <th>Birlik</th>
                      <th>Tracking</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {cargoItems.map((item) => (
                      <tr
                        key={item.id}
                        className={item.is_complete ? 'data-table__row--loaded' : undefined}
                      >
                        <td>{item.name}</td>
                        <td>{item.planned_quantity ?? item.quantity}</td>
                        <td>{item.shipped_quantity ?? '-'}</td>
                        <td>{item.accepted_quantity ?? 0}</td>
                        <td>{item.rejected_quantity ?? 0}</td>
                        <td>{item.remaining_quantity ?? '-'}</td>
                        <td>{item.measurement_unit || '-'}</td>
                        <td>
                          <Link to={`/tracking/${item.tracking_id}`}>#{item.tracking_id}</Link>
                        </td>
                        <td>
                          {item.is_complete ? (
                            <span className="content-message">Yakunlangan</span>
                          ) : (
                            <button
                              type="button"
                              className="primary-button"
                              disabled={acceptingId === item.id}
                              onClick={() => openAcceptDialog(item)}
                            >
                              Qabul qilish
                            </button>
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

      {acceptDialog && (
        <div
          className="dialog-overlay"
          onClick={acceptingId ? undefined : () => setAcceptDialog(null)}
        >
          <div
            className="dialog-card dialog-card--kirim"
            role="dialog"
            aria-modal="true"
            aria-labelledby="kirim-accept-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dialog-card__titlebar dialog-card__titlebar--kirim">
              <div>
                <h2 id="kirim-accept-title" className="dialog-card__title">
                  Kirim qabul qilish
                </h2>
                <p className="kirim-accept-dialog__subtitle">
                  {acceptDialog.item.name}
                  {acceptDialog.item.model ? ` · ${acceptDialog.item.model}` : ''}
                </p>
              </div>
              <button
                type="button"
                className="kirim-accept-dialog__close"
                onClick={() => setAcceptDialog(null)}
                disabled={acceptingId !== null}
                aria-label="Yopish"
              >
                ×
              </button>
            </div>

            <div className="dialog-card__body kirim-accept-dialog__body">
              <div className="kirim-accept-dialog__meta">
                <span className="kirim-accept-dialog__chip">
                  Tracking #{acceptDialog.item.tracking_id}
                </span>
                {acceptDialog.item.car_number && (
                  <span className="kirim-accept-dialog__chip">
                    {acceptDialog.item.car_number}
                  </span>
                )}
                {acceptDialog.item.batch && (
                  <span className="kirim-accept-dialog__chip">
                    Batch: {acceptDialog.item.batch}
                  </span>
                )}
                {acceptDialog.item.measurement_unit && (
                  <span className="kirim-accept-dialog__chip">
                    {acceptDialog.item.measurement_unit}
                  </span>
                )}
              </div>

              <div className="kirim-accept-dialog__stats">
                <article className="kirim-accept-dialog__stat">
                  <span className="kirim-accept-dialog__stat-label">Reja</span>
                  <strong>{acceptDialog.item.planned_quantity ?? acceptDialog.item.quantity}</strong>
                </article>
                <article className="kirim-accept-dialog__stat">
                  <span className="kirim-accept-dialog__stat-label">Ortilgan</span>
                  <strong>{acceptDialog.item.shipped_quantity ?? '-'}</strong>
                </article>
                <article className="kirim-accept-dialog__stat">
                  <span className="kirim-accept-dialog__stat-label">Avval qabul</span>
                  <strong>{acceptDialog.item.accepted_quantity ?? 0}</strong>
                </article>
                <article className="kirim-accept-dialog__stat kirim-accept-dialog__stat--highlight">
                  <span className="kirim-accept-dialog__stat-label">Qolgan</span>
                  <strong>{acceptDialog.item.remaining_quantity}</strong>
                </article>
              </div>

              <div className="kirim-accept-dialog__section">
                <h3 className="kirim-accept-dialog__section-title">Miqdorlar</h3>
                <p className="kirim-accept-dialog__hint">
                  Kelgan miqdor = Qabul qilinadigan + Rad etilgan
                </p>
                <div className="kirim-accept-dialog__qty-grid">
                  <label className="kirim-accept-dialog__qty-field kirim-accept-dialog__qty-field--received">
                    <span>Kelgan</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      max={acceptDialog.item.remaining_quantity}
                      value={acceptDialog.received_quantity}
                      onChange={(event) =>
                        updateAcceptField('received_quantity', event.target.value)
                      }
                    />
                  </label>
                  <label className="kirim-accept-dialog__qty-field kirim-accept-dialog__qty-field--accepted">
                    <span>Qabul</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      max={acceptDialog.received_quantity}
                      value={acceptDialog.accepted_quantity}
                      onChange={(event) =>
                        updateAcceptField('accepted_quantity', event.target.value)
                      }
                    />
                  </label>
                  <label className="kirim-accept-dialog__qty-field kirim-accept-dialog__qty-field--rejected">
                    <span>Rad</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      max={acceptDialog.received_quantity}
                      value={acceptDialog.rejected_quantity}
                      onChange={(event) =>
                        updateAcceptField('rejected_quantity', event.target.value)
                      }
                    />
                  </label>
                </div>
              </div>

              {Number(acceptDialog.rejected_quantity) > 0 && (
                <div className="kirim-accept-dialog__exception">
                  <h3 className="kirim-accept-dialog__section-title">Muammo ma&apos;lumotlari</h3>
                  <div className="kirim-accept-dialog__exception-grid">
                    <label>
                      Muammo turi
                      <select
                        value={acceptDialog.exception_code}
                        onChange={(event) =>
                          updateAcceptField('exception_code', event.target.value)
                        }
                      >
                        {EXCEPTION_CODES.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Summa ($)
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={canViewWarehouseCosts ? acceptDialog.amount_usd : ''}
                        onChange={(event) => updateAcceptField('amount_usd', event.target.value)}
                        required={canViewWarehouseCosts}
                        disabled={!canViewWarehouseCosts}
                        placeholder={canViewWarehouseCosts ? undefined : MONEY_MASK}
                      />
                      {canViewWarehouseCosts &&
                      acceptDialog.amount_usd !== '' &&
                      Number(acceptDialog.usd_cny_rate || usdCnyRate) > 0 ? (
                        <span className="zayavka-form__hint">
                          {formatCnyApproxMasked(
                            acceptDialog.amount_usd,
                            acceptDialog.usd_cny_rate || usdCnyRate,
                            true,
                          )}
                        </span>
                      ) : !canViewWarehouseCosts ? (
                        <span className="zayavka-form__hint">{MONEY_MASK}</span>
                      ) : null}
                    </label>
                    <label className="kirim-accept-dialog__comment">
                      Izoh
                      <textarea
                        rows={3}
                        placeholder="Qisqa izoh kiriting..."
                        value={acceptDialog.comment}
                        onChange={(event) => updateAcceptField('comment', event.target.value)}
                      />
                    </label>
                  </div>
                  {acceptValidationError && (
                    <p className="form-error">{acceptValidationError}</p>
                  )}
                </div>
              )}

              <div className="dialog-card__actions kirim-accept-dialog__actions">
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => setAcceptDialog(null)}
                  disabled={acceptingId !== null}
                >
                  Bekor qilish
                </button>
                <button
                  type="button"
                  className="primary-button"
                  disabled={acceptingId === acceptDialog.item.id}
                  onClick={handleAccept}
                >
                  {acceptingId === acceptDialog.item.id ? 'Saqlanmoqda...' : 'Qabul qilish'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={showVolumeDialog && Boolean(zayavka)}
        title="To'liq hajm ma'lumotlari"
        className="zayavka-preview-modal__content--compact"
        onClose={() => setShowVolumeDialog(false)}
      >
        <div className="zayavka-volume-dialog">
          <h3>To&apos;liq hajm ma&apos;lumotlari</h3>
          <p>Uzunlik: {zayavka?.volume_length}</p>
          <p>Kenglik: {zayavka?.volume_width}</p>
          <p>Balandlik: {zayavka?.volume_height}</p>
          <p>
            Natija (m³): <strong>{zayavka?.volume_m3?.toFixed?.(4) ?? zayavka?.volume_m3}</strong>
          </p>
        </div>
      </Modal>
    </section>
  )
}

export default KirimZayavkaDetailPage
