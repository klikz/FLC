import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { fetchWarehouseBalance, fetchWarehouseExceptions, fetchWarehouses } from '../services/api'
import {
  getExceptionCodeLabel,
  getExceptionStatusLabel,
} from '../utils/warehouseExceptions'

const STATUS_LABELS = {
  omborda: 'Omborda',
  yolda_ichki: "Yo'lda ichki-ombor",
  chiqarilgan: 'Chiqarilgan',
}

function BalansPage({ warehouseType = 'tashqi' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [warehouses, setWarehouses] = useState([])
  const [warehouseId, setWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [warehouse, setWarehouse] = useState(null)
  const [balanceItems, setBalanceItems] = useState([])
  const [loadingWarehouses, setLoadingWarehouses] = useState(true)
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [exceptionDialog, setExceptionDialog] = useState(null)
  const [loadingExceptions, setLoadingExceptions] = useState(false)

  const title = warehouseType === 'ichki' ? 'Ichki ombor — Balans' : 'Tashqi ombor — Balans'
  const subtitle =
    warehouseType === 'ichki'
      ? 'Ichki ombordagi mavjud yuklar'
      : "Ombordagi mavjud yuklar (omborda / yo'lda ichki-ombor)"

  useEffect(() => {
    let active = true
    async function loadWarehouses() {
      setLoadingWarehouses(true)
      try {
        const data = await fetchWarehouses(warehouseType)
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
  }, [warehouseType])

  useEffect(() => {
    let active = true
    async function loadBalance() {
      if (!warehouseId) {
        setWarehouse(null)
        setBalanceItems([])
        return
      }
      setLoadingBalance(true)
      try {
        const data = await fetchWarehouseBalance(warehouseId)
        if (active) {
          setWarehouse(data.warehouse || null)
          setBalanceItems(data.balance || [])
        }
      } catch {
        if (active) {
          setWarehouse(null)
          setBalanceItems([])
        }
      } finally {
        if (active) {
          setLoadingBalance(false)
        }
      }
    }
    loadBalance()
    return () => {
      active = false
    }
  }, [warehouseId])

  const openExceptionDialog = async (item) => {
    if (!warehouseId || !item?.cargo_item_id) {
      return
    }
    setExceptionDialog({
      item,
      exceptions: [],
    })
    setLoadingExceptions(true)
    try {
      const data = await fetchWarehouseExceptions(warehouseId, {
        cargo_item_id: item.cargo_item_id,
        open_only: true,
      })
      setExceptionDialog({
        item,
        exceptions: data.exceptions || [],
      })
    } catch {
      setExceptionDialog({
        item,
        exceptions: [],
      })
    } finally {
      setLoadingExceptions(false)
    }
  }

  const closeExceptionDialog = () => {
    setExceptionDialog(null)
    setLoadingExceptions(false)
  }

  const openBalanceDetail = (item) => {
    if (!warehouseId || !item?.id) return
    const base = warehouseType === 'ichki' ? '/ombor/ichki/balans' : '/ombor/balans'
    navigate(`${base}/${warehouseId}/${item.id}`)
  }

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
          {warehouse && (
            <p className="content-card__meta">
              Jami: {warehouse.balance_item_count || 0} ta yuk pozitsiyasi
            </p>
          )}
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
          <h2>Ombordagi yuklar</h2>
          {!warehouseId && !loadingWarehouses && (
            <p className="content-message">Avval omborni tanlang</p>
          )}
          {warehouseId && loadingBalance && (
            <p className="content-message">Balans yuklanmoqda...</p>
          )}
          {warehouseId && !loadingBalance && balanceItems.length === 0 && (
            <p className="content-message">Bu omborda yuklar topilmadi</p>
          )}
          {warehouseId && !loadingBalance && balanceItems.length > 0 && (
            <div className="table-wrap table-wrap--fill">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Zayavka</th>
                    <th>Nomi</th>
                    <th>Model</th>
                    <th>Ortilgan</th>
                    <th>Qabul qilingan</th>
                    <th>Mavjud</th>
                    <th>Birlik</th>
                    <th>Batch</th>
                    <th>Status</th>
                    <th>Tracking</th>
                    <th>Qabul sanasi</th>
                    <th>Muammo</th>
                  </tr>
                </thead>
                <tbody>
                  {balanceItems.map((item) => (
                    <tr
                      key={item.id}
                      className={[
                        item.has_open_exception ? 'data-table__row--exception' : '',
                        'data-table__row--clickable',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => openBalanceDetail(item)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          openBalanceDetail(item)
                        }
                      }}
                      tabIndex={0}
                      role="link"
                    >
                      <td>
                        #{item.zayavka_id} {item.zayavka_name || ''}
                      </td>
                      <td>{item.name}</td>
                      <td>{item.model || '-'}</td>
                      <td>{item.shipped_quantity ?? '-'}</td>
                      <td>{item.accepted_quantity ?? item.quantity}</td>
                      <td>{item.available_quantity ?? item.quantity}</td>
                      <td>{item.measurement_unit || '-'}</td>
                      <td>{item.batch || '-'}</td>
                      <td>{STATUS_LABELS[item.status] || item.status}</td>
                      <td>#{item.tracking_id}</td>
                      <td className="data-table__date">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString('uz-UZ')
                          : '-'}
                      </td>
                      <td>
                        {item.has_open_exception ? (
                          <button
                            type="button"
                            className="zayavka-issue-label zayavka-issue-label--button"
                            onClick={(event) => {
                              event.stopPropagation()
                              openExceptionDialog(item)
                            }}
                          >
                            Muammo
                          </button>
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

      {exceptionDialog && (
        <div className="dialog-overlay" onClick={closeExceptionDialog}>
          <div
            className="dialog-card dialog-card--kirim"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dialog-card__titlebar dialog-card__titlebar--kirim">
              <div>
                <h2 className="dialog-card__title">Muammo tafsiloti</h2>
                <p className="kirim-accept-dialog__subtitle">
                  {exceptionDialog.item.name}
                  {exceptionDialog.item.model ? ` · ${exceptionDialog.item.model}` : ''}
                  {` · Zayavka #${exceptionDialog.item.zayavka_id}`}
                </p>
              </div>
              <button type="button" className="ghost-button" onClick={closeExceptionDialog}>
                Yopish
              </button>
            </div>
            <div className="dialog-card__body">
              {loadingExceptions && <p className="content-message">Yuklanmoqda...</p>}
              {!loadingExceptions && exceptionDialog.exceptions.length === 0 && (
                <p className="content-message">Ochiq muammo topilmadi</p>
              )}
              {!loadingExceptions && exceptionDialog.exceptions.length > 0 && (
                <div className="exception-detail-list">
                  {exceptionDialog.exceptions.map((exception) => (
                    <article key={exception.id} className="exception-detail-card">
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
                        <span className="exception-detail-card__label">Izoh</span>
                        <span>{exception.comment || '-'}</span>
                      </div>
                      <div className="exception-detail-card__row">
                        <span className="exception-detail-card__label">Yozgan</span>
                        <span>
                          {exception.created_by_username || '-'}
                          {exception.created_at
                            ? ` · ${new Date(exception.created_at).toLocaleString('uz-UZ')}`
                            : ''}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default BalansPage
