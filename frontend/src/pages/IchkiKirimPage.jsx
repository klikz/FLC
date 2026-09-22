import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  acceptWarehouseTransferKirim,
  fetchChinaTruckSettings,
  fetchPendingWarehouseTransfers,
  fetchWarehouses,
} from '../services/api'
import { buildKirimAcceptPayload, validateKirimAcceptPayload } from '../utils/kirimAccept'
import { formatCnyApproxMasked, MONEY_MASK } from '../utils/money'
import { EXCEPTION_CODES } from '../utils/warehouseExceptions'

function IchkiKirimPage() {
  const [searchParams] = useSearchParams()
  const { canViewWarehouseCosts } = useAuth()
  const [warehouses, setWarehouses] = useState([])
  const [warehouseId, setWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [loadingWarehouses, setLoadingWarehouses] = useState(true)
  const [transfers, setTransfers] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedTransfer, setSelectedTransfer] = useState(null)
  const [acceptDialog, setAcceptDialog] = useState(null)
  const [acceptValidationError, setAcceptValidationError] = useState('')
  const [acceptingId, setAcceptingId] = useState(null)
  const [usdCnyRate, setUsdCnyRate] = useState(7.2)
  const transferRequestIdRef = useRef(0)
  const warehouseIdRef = useRef(warehouseId)
  const selectedTransferIdRef = useRef(selectedTransfer?.id)
  const mountedRef = useRef(true)
  warehouseIdRef.current = warehouseId
  selectedTransferIdRef.current = selectedTransfer?.id

  const loadTransfers = useCallback(async (id) => {
    const requestId = ++transferRequestIdRef.current
    if (!id) {
      setTransfers([])
      setLoading(false)
      return null
    }
    setTransfers([])
    setLoading(true)
    try {
      const data = await fetchPendingWarehouseTransfers(id)
      if (requestId === transferRequestIdRef.current && id === warehouseIdRef.current) {
        setTransfers(data.transfers || [])
        return data
      }
    } catch {
      if (requestId === transferRequestIdRef.current && id === warehouseIdRef.current) {
        setTransfers([])
      }
    } finally {
      if (requestId === transferRequestIdRef.current && id === warehouseIdRef.current) {
        setLoading(false)
      }
    }
    return null
  }, [])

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
      transferRequestIdRef.current += 1
    }
  }, [])

  useEffect(() => {
    let active = true
    async function loadWarehouses() {
      setLoadingWarehouses(true)
      try {
        const data = await fetchWarehouses('ichki')
        if (!active) return
        setWarehouses(data)
        setWarehouseId((current) => {
          if (current && data.some((item) => String(item.id) === String(current))) {
            return String(current)
          }
          return data.length > 0 ? String(data[0].id) : ''
        })
      } catch {
        if (active) {
          setWarehouses([])
          setWarehouseId('')
        }
      } finally {
        if (active) {
          setLoadingWarehouses(false)
        }
      }
    }
    loadWarehouses()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    loadTransfers(warehouseId)
    setSelectedTransfer(null)
    setAcceptDialog(null)
    return () => {
      transferRequestIdRef.current += 1
    }
  }, [warehouseId, loadTransfers])

  const openAccept = (line) => {
    const remaining = line.remaining_quantity ?? line.shipped_quantity - line.received_quantity
    setAcceptDialog({
      line,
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

  const updateField = (field, value) => {
    setAcceptDialog((current) => {
      if (!current) return current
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
    if (!acceptDialog || !selectedTransfer) return
    const { line } = acceptDialog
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
    const requestWarehouseId = warehouseId
    const requestTransferId = selectedTransfer.id
    setAcceptingId(line.id)
    try {
      const data = await acceptWarehouseTransferKirim(requestWarehouseId, requestTransferId, {
        transfer_line_id: line.id,
        ...payload,
      })
      if (
        !mountedRef.current ||
        requestWarehouseId !== warehouseIdRef.current ||
        requestTransferId !== selectedTransferIdRef.current
      ) {
        return
      }
      setAcceptDialog(null)
      setSelectedTransfer(data.transfer)
      await loadTransfers(requestWarehouseId)
      if (
        !mountedRef.current ||
        requestWarehouseId !== warehouseIdRef.current ||
        requestTransferId !== selectedTransferIdRef.current
      ) {
        return
      }
      if (data.transfer?.status === 'received') {
        setSelectedTransfer(null)
      }
    } catch {
      // toast
    } finally {
      if (
        mountedRef.current &&
        requestWarehouseId === warehouseIdRef.current &&
        requestTransferId === selectedTransferIdRef.current
      ) {
        setAcceptingId(null)
      }
    }
  }

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>Ichki ombor — Kirim</h1>
          <p>Tashqi ombordan yo&apos;ldagi transferlarni qabul qilish</p>
        </div>
        <div className="warehouse-picker" role="group" aria-label="Ombor tanlash">
          {loadingWarehouses && <p className="content-message">Omborlar yuklanmoqda...</p>}
          {!loadingWarehouses && warehouses.length === 0 && (
            <p className="content-message">Ombor topilmadi</p>
          )}
          {!loadingWarehouses &&
            warehouses.map((item) => {
              const selected = String(warehouseId) === String(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`warehouse-picker__btn${selected ? ' is-active' : ''}`}
                  aria-pressed={selected}
                  onClick={() => setWarehouseId(String(item.id))}
                >
                  {item.name}
                </button>
              )
            })}
        </div>
      </div>

      <div className="zayavka-form">
        <div className="zayavka-form__section">
          <h2>Yo&apos;ldagi transferlar</h2>
          {!warehouseId && !loadingWarehouses && (
            <p className="content-message">Avval omborni tanlang</p>
          )}
          {warehouseId && loading && <p className="content-message">Yuklanmoqda...</p>}
          {warehouseId && !loading && transfers.length === 0 && (
            <p className="content-message">Yo&apos;ldagi transferlar yo&apos;q</p>
          )}
          {warehouseId && !loading && transfers.length > 0 && (
            <div className="table-wrap table-wrap--fill">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Qayerdan</th>
                    <th>Mashina</th>
                    <th>Haydovchi</th>
                    <th>Sana</th>
                    <th>Status</th>
                    <th>Qatorlar</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.map((item) => (
                    <tr
                      key={item.id}
                      className="data-table__row--clickable"
                      onClick={() => setSelectedTransfer(item)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setSelectedTransfer(item)
                        }
                      }}
                      tabIndex={0}
                      role="button"
                    >
                      <td>#{item.id}</td>
                      <td>{item.from_warehouse_name}</td>
                      <td>{item.car_number}</td>
                      <td>{item.driver_name || '-'}</td>
                      <td>{item.loading_date}</td>
                      <td>{item.status}</td>
                      <td>{item.lines?.length || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedTransfer && (
          <div className="zayavka-form__section">
            <h2>
              Transfer #{selectedTransfer.id} — {selectedTransfer.car_number}
            </h2>
            <p>
              <Link to={`/ombor/ichki/transfer/${selectedTransfer.id}`}>Hujjatlarni ko&apos;rish</Link>
            </p>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Zayavka</th>
                    <th>Nomi</th>
                    <th>Ortilgan</th>
                    <th>Qabul</th>
                    <th>Rad</th>
                    <th>Qolgan</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(selectedTransfer.lines || []).map((line) => (
                    <tr key={line.id} className={line.is_complete ? 'data-table__row--loaded' : undefined}>
                      <td>
                        #{line.zayavka_id} {line.zayavka_name || ''}
                      </td>
                      <td>{line.name}</td>
                      <td>{line.shipped_quantity}</td>
                      <td>{line.accepted_quantity}</td>
                      <td>{line.rejected_quantity}</td>
                      <td>{line.remaining_quantity}</td>
                      <td>
                        {line.is_complete ? (
                          'Yakunlangan'
                        ) : (
                          <button
                            type="button"
                            className="primary-button"
                            onClick={() => openAccept(line)}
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
          </div>
        )}
      </div>

      {acceptDialog && (
        <div className="dialog-overlay" onClick={() => setAcceptDialog(null)}>
          <div className="dialog-card dialog-card--kirim" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-card__titlebar">
              <h2 className="dialog-card__title">Ichki kirim — {acceptDialog.line.name}</h2>
            </div>
            <div className="dialog-card__body kirim-accept-dialog__body">
              <p>
                Qolgan: <strong>{acceptDialog.line.remaining_quantity}</strong>
              </p>
              <div className="kirim-accept-dialog__qty-grid">
                <label className="kirim-accept-dialog__qty-field kirim-accept-dialog__qty-field--received">
                  <span>Kelgan</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={acceptDialog.received_quantity}
                    onChange={(e) => updateField('received_quantity', e.target.value)}
                  />
                </label>
                <label className="kirim-accept-dialog__qty-field kirim-accept-dialog__qty-field--accepted">
                  <span>Qabul</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={acceptDialog.accepted_quantity}
                    onChange={(e) => updateField('accepted_quantity', e.target.value)}
                  />
                </label>
                <label className="kirim-accept-dialog__qty-field kirim-accept-dialog__qty-field--rejected">
                  <span>Rad</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={acceptDialog.rejected_quantity}
                    onChange={(e) => updateField('rejected_quantity', e.target.value)}
                  />
                </label>
              </div>
              {Number(acceptDialog.rejected_quantity) > 0 && (
                <div className="kirim-accept-dialog__exception">
                  <label>
                    Muammo turi
                    <select
                      value={acceptDialog.exception_code}
                      onChange={(e) => updateField('exception_code', e.target.value)}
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
                      onChange={(e) => updateField('amount_usd', e.target.value)}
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
                  <label>
                    Izoh
                    <textarea
                      rows={2}
                      value={acceptDialog.comment}
                      onChange={(e) => updateField('comment', e.target.value)}
                    />
                  </label>
                  {acceptValidationError && (
                    <p className="form-error">{acceptValidationError}</p>
                  )}
                </div>
              )}
              <div className="dialog-card__actions">
                <button type="button" className="ghost-button" onClick={() => setAcceptDialog(null)}>
                  Bekor
                </button>
                <button
                  type="button"
                  className="primary-button"
                  disabled={acceptingId !== null}
                  onClick={handleAccept}
                >
                  {acceptingId ? 'Saqlanmoqda...' : 'Qabul qilish'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default IchkiKirimPage
