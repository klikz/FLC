import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useToast } from '../contexts/ToastContext'
import {
  dispatchWarehouseChiqim,
  fetchReceivers,
  fetchWarehouseBalance,
  fetchWarehouseRecentChiqim,
  fetchWarehouses,
} from '../services/api'

const EMPTY_TRANSPORT = { car_number: '', driver_name: '', driver_phone: '' }

function availableOf(item) {
  return Number(item.available_quantity ?? item.quantity) || 0
}

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString('uz-UZ') : '-'
}

function ChiqimCreatePage({ warehouseType = 'tashqi' }) {
  const [searchParams] = useSearchParams()
  const { showSuccess, showError } = useToast()
  const isIchki = warehouseType === 'ichki'
  const [warehouses, setWarehouses] = useState([])
  const [receivers, setReceivers] = useState([])
  const [warehouseId, setWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [balanceItems, setBalanceItems] = useState([])
  const [recentChiqimItems, setRecentChiqimItems] = useState([])
  const [loadingWarehouses, setLoadingWarehouses] = useState(true)
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [search, setSearch] = useState('')
  // balance_item_id -> chiqariladigan miqdor (string, input qiymati)
  const [selected, setSelected] = useState({})
  const [receiverId, setReceiverId] = useState('')
  const [transport, setTransport] = useState(EMPTY_TRANSPORT)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const requestIdRef = useRef(0)

  const title = isIchki ? 'Ichki ombor — Chiqim' : 'Tashqi ombor — Chiqim'

  const loadBalanceData = useCallback(async (id) => {
    const requestId = ++requestIdRef.current
    if (!id) {
      setBalanceItems([])
      setRecentChiqimItems([])
      return
    }
    setLoadingBalance(true)
    try {
      const [balanceData, chiqimData] = await Promise.all([
        fetchWarehouseBalance(id),
        fetchWarehouseRecentChiqim(id),
      ])
      if (requestId !== requestIdRef.current) return
      setBalanceItems(
        (balanceData.balance || []).filter(
          (item) => item.status === 'omborda' && availableOf(item) > 0,
        ),
      )
      setRecentChiqimItems(chiqimData.chiqim || [])
    } catch {
      if (requestId === requestIdRef.current) {
        setBalanceItems([])
        setRecentChiqimItems([])
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingBalance(false)
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    async function loadWarehouses() {
      setLoadingWarehouses(true)
      try {
        const [warehouseList, receiverList] = await Promise.all([
          fetchWarehouses(warehouseType),
          fetchReceivers(),
        ])
        if (!active) return
        setWarehouses(warehouseList)
        setReceivers(receiverList || [])
        setWarehouseId((current) => {
          if (current && warehouseList.some((item) => String(item.id) === String(current))) {
            return String(current)
          }
          return warehouseList.length > 0 ? String(warehouseList[0].id) : ''
        })
      } catch {
        if (active) {
          setWarehouses([])
          setReceivers([])
          setWarehouseId('')
        }
      } finally {
        if (active) setLoadingWarehouses(false)
      }
    }
    loadWarehouses()
    return () => {
      active = false
    }
  }, [warehouseType])

  useEffect(() => {
    setSelected({})
    setSearch('')
    loadBalanceData(warehouseId)
    return () => {
      requestIdRef.current += 1
    }
  }, [warehouseId, loadBalanceData])

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return balanceItems
    return balanceItems.filter((item) =>
      [item.name, item.model, item.batch, item.zayavka_name, `#${item.zayavka_id}`, `#${item.tracking_id}`]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [balanceItems, search])

  const selectedItems = useMemo(
    () => balanceItems.filter((item) => selected[item.id] !== undefined),
    [balanceItems, selected],
  )

  const lineErrors = useMemo(() => {
    const errors = {}
    selectedItems.forEach((item) => {
      const qty = Number(selected[item.id])
      if (!qty || qty <= 0) errors[item.id] = 'Miqdor kiriting'
      else if (qty > availableOf(item)) errors[item.id] = `Maks. ${availableOf(item)}`
    })
    return errors
  }, [selectedItems, selected])

  const allFilteredSelected =
    filteredItems.length > 0 && filteredItems.every((item) => selected[item.id] !== undefined)

  const toggleItem = (item) => {
    setSelected((current) => {
      const next = { ...current }
      if (next[item.id] !== undefined) delete next[item.id]
      else next[item.id] = String(availableOf(item))
      return next
    })
  }

  const toggleAllFiltered = () => {
    setSelected((current) => {
      const next = { ...current }
      if (allFilteredSelected) {
        filteredItems.forEach((item) => delete next[item.id])
      } else {
        filteredItems.forEach((item) => {
          if (next[item.id] === undefined) next[item.id] = String(availableOf(item))
        })
      }
      return next
    })
  }

  const updateQuantity = (id, value) => {
    setSelected((current) => ({ ...current, [id]: value }))
  }

  const updateTransport = (field, value) => {
    setTransport((current) => ({ ...current, [field]: value }))
  }

  const fullyDispatchedCount = selectedItems.filter(
    (item) => Number(selected[item.id]) >= availableOf(item),
  ).length

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (selectedItems.length === 0) return showError('Kamida bitta yukni tanlang')
    if (Object.keys(lineErrors).length > 0) return showError('Chiqim miqdorlarini tekshiring')
    if (isIchki && !receiverId) return showError('Mijozni tanlang')
    if (isIchki && !transport.car_number.trim()) return showError('Mashina raqamini kiriting')

    setSubmitting(true)
    try {
      await dispatchWarehouseChiqim(warehouseId, {
        receiver_id: receiverId ? Number(receiverId) : 0,
        car_number: transport.car_number.trim(),
        driver_name: transport.driver_name.trim(),
        driver_phone: transport.driver_phone.trim(),
        lines: selectedItems.map((item) => ({
          balance_item_id: item.id,
          dispatched_quantity: Number(selected[item.id]),
          comment: comment.trim(),
        })),
      })
      showSuccess(`${selectedItems.length} ta yuk chiqim qilindi`)
      setSelected({})
      setTransport(EMPTY_TRANSPORT)
      setComment('')
      setReceiverId('')
      await loadBalanceData(warehouseId)
    } catch {
      // toast interceptor shows backend error
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="content-card content-card--fill chiqim-page">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>{title}</h1>
          <p>
            {isIchki
              ? "Yuklarni tanlang, mijoz va mashina ma'lumotlarini kiriting"
              : 'Ombordan yuk chiqarish (GDN — Goods Dispatch Note)'}
          </p>
        </div>
        <div className="warehouse-picker" role="group" aria-label="Ombor tanlash">
          {loadingWarehouses && <p className="content-message">Omborlar yuklanmoqda...</p>}
          {!loadingWarehouses && warehouses.length === 0 && (
            <p className="content-message">Ombor topilmadi</p>
          )}
          {!loadingWarehouses &&
            warehouses.map((item) => {
              const active = String(warehouseId) === String(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`warehouse-picker__btn${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setWarehouseId(String(item.id))}
                >
                  {item.name}
                </button>
              )
            })}
        </div>
      </div>

      <form className="zayavka-form chiqim-layout" onSubmit={handleSubmit}>
        <div className="zayavka-form__section chiqim-items">
          <div className="chiqim-section-head">
            <div>
              <h2>Ombordagi yuklar</h2>
              <span className="chiqim-section-head__meta">
                {balanceItems.length} ta pozitsiya
                {selectedItems.length > 0 && ` · ${selectedItems.length} ta tanlandi`}
              </span>
            </div>
            <input
              type="search"
              className="chiqim-search"
              placeholder="Qidirish: nomi, model, zayavka, batch..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              disabled={!warehouseId || balanceItems.length === 0}
            />
          </div>

          {!warehouseId && !loadingWarehouses && (
            <p className="content-message">Avval omborni tanlang</p>
          )}
          {warehouseId && loadingBalance && (
            <p className="content-message">Yuklar yuklanmoqda...</p>
          )}
          {warehouseId && !loadingBalance && balanceItems.length === 0 && (
            <div className="chiqim-empty">Chiqarish uchun omborda yuk yo&apos;q</div>
          )}
          {warehouseId && !loadingBalance && balanceItems.length > 0 && filteredItems.length === 0 && (
            <div className="chiqim-empty">Qidiruv bo&apos;yicha yuk topilmadi</div>
          )}
          {warehouseId && !loadingBalance && filteredItems.length > 0 && (
            <div className="table-wrap">
              <table className="data-table chiqim-table">
                <thead>
                  <tr>
                    <th className="chiqim-table__check">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleAllFiltered}
                        aria-label="Hammasini tanlash"
                      />
                    </th>
                    <th>Yuk</th>
                    <th>Zayavka</th>
                    <th>Batch</th>
                    <th className="chiqim-table__num">Mavjud</th>
                    <th className="chiqim-table__qty">Chiqim</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => {
                    const isSelected = selected[item.id] !== undefined
                    const error = lineErrors[item.id]
                    return (
                      <tr
                        key={item.id}
                        className={`chiqim-table__row${isSelected ? ' is-selected' : ''}`}
                        onClick={() => toggleItem(item)}
                      >
                        <td className="chiqim-table__check">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleItem(item)}
                            onClick={(event) => event.stopPropagation()}
                            aria-label={`${item.name} tanlash`}
                          />
                        </td>
                        <td>
                          <div className="chiqim-cargo">
                            <strong>{item.name}</strong>
                            {item.model && <span>{item.model}</span>}
                          </div>
                        </td>
                        <td>
                          <div className="chiqim-cargo">
                            <span>#{item.zayavka_id} {item.zayavka_name || ''}</span>
                            <span>Tracking #{item.tracking_id}</span>
                          </div>
                        </td>
                        <td>{item.batch || '-'}</td>
                        <td className="chiqim-table__num">
                          {availableOf(item)} <small>{item.measurement_unit || ''}</small>
                        </td>
                        <td className="chiqim-table__qty" onClick={(event) => event.stopPropagation()}>
                          {isSelected ? (
                            <div className="chiqim-qty">
                              <input
                                type="number"
                                min="0"
                                max={availableOf(item)}
                                step="any"
                                value={selected[item.id]}
                                className={error ? 'is-invalid' : undefined}
                                onChange={(event) => updateQuantity(item.id, event.target.value)}
                                aria-label={`${item.name} chiqim miqdori`}
                              />
                              {error && <span className="chiqim-qty__error">{error}</span>}
                            </div>
                          ) : (
                            <span className="chiqim-qty__placeholder">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="zayavka-form__section chiqim-panel">
          <h2>Chiqim hujjati</h2>

          <div className="chiqim-panel__group">
            <span className="chiqim-panel__label">Mijoz</span>
            <label>
              <select
                aria-label="Mijoz"
                value={receiverId}
                onChange={(event) => setReceiverId(event.target.value)}
                required={isIchki}
              >
                <option value="">{isIchki ? 'Mijozni tanlang' : "Tanlang yoki bo'sh qoldiring"}</option>
                {receivers.map((receiver) => (
                  <option key={receiver.id} value={receiver.id}>
                    {receiver.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="chiqim-panel__group">
            <span className="chiqim-panel__label">Mashina</span>
            <label>
              Mashina raqami{isIchki && <em className="chiqim-required">*</em>}
              <input
                type="text"
                value={transport.car_number}
                onChange={(event) => updateTransport('car_number', event.target.value.toUpperCase())}
                placeholder="01 A 123 BC"
                required={isIchki}
              />
            </label>
            <div className="chiqim-panel__row">
              <label>
                Haydovchi
                <input
                  type="text"
                  value={transport.driver_name}
                  onChange={(event) => updateTransport('driver_name', event.target.value)}
                  placeholder="F.I.Sh."
                />
              </label>
              <label>
                Telefon
                <input
                  type="tel"
                  value={transport.driver_phone}
                  onChange={(event) => updateTransport('driver_phone', event.target.value)}
                  placeholder="+998 90 123 45 67"
                />
              </label>
            </div>
          </div>

          <label>
            Izoh
            <textarea rows={2} value={comment} onChange={(event) => setComment(event.target.value)} />
          </label>

          <div className="chiqim-summary">
            <div className="chiqim-summary__head">
              <span>Tanlangan yuklar</span>
              <strong>{selectedItems.length}</strong>
            </div>
            {selectedItems.length === 0 ? (
              <p className="chiqim-summary__empty">Chapdagi ro&apos;yxatdan yuklarni belgilang</p>
            ) : (
              <ul className="chiqim-summary__list">
                {selectedItems.map((item) => (
                  <li key={item.id}>
                    <span>{item.name}</span>
                    <span>
                      {selected[item.id] || 0} / {availableOf(item)} {item.measurement_unit || ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {fullyDispatchedCount > 0 && (
              <p className="chiqim-summary__hint">
                {fullyDispatchedCount} ta yuk to&apos;liq chiqariladi va balansdan olib tashlanadi
              </p>
            )}
          </div>

          <button
            type="submit"
            className="primary-button chiqim-submit"
            disabled={submitting || selectedItems.length === 0 || !warehouseId}
          >
            {submitting ? 'Chiqarilmoqda...' : `Chiqim qilish${selectedItems.length ? ` (${selectedItems.length})` : ''}`}
          </button>
        </aside>

        <div className="zayavka-form__section chiqim-recent">
          <div className="chiqim-section-head">
            <h2>Oxirgi 10 ta chiqim</h2>
          </div>
          {warehouseId && !loadingBalance && recentChiqimItems.length === 0 && (
            <div className="chiqim-empty">Chiqimlar hali yo&apos;q</div>
          )}
          {recentChiqimItems.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sana</th>
                    <th>Yuk</th>
                    <th>Zayavka</th>
                    <th>Chiqarilgan</th>
                    <th>Qolgan</th>
                    <th>Mijoz</th>
                    <th>Mashina</th>
                    <th>Haydovchi</th>
                    <th>Chiqargan</th>
                  </tr>
                </thead>
                <tbody>
                  {recentChiqimItems.map((item) => (
                    <tr key={item.id}>
                      <td className="data-table__date">{formatDateTime(item.dispatched_at)}</td>
                      <td>
                        <div className="chiqim-cargo">
                          <strong>{item.name}</strong>
                          {item.model && <span>{item.model}</span>}
                        </div>
                      </td>
                      <td>#{item.zayavka_id} {item.zayavka_name || ''}</td>
                      <td>
                        {item.dispatched_quantity} {item.measurement_unit || ''}
                      </td>
                      <td>{item.balance_after || 0}</td>
                      <td>{item.recipient_name || '-'}</td>
                      <td>
                        {item.dispatch_car_number ? (
                          <span className="chiqim-plate">{item.dispatch_car_number}</span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        {item.driver_name || '-'}
                        {item.driver_phone && <div className="chiqim-muted">{item.driver_phone}</div>}
                      </td>
                      <td>{item.dispatched_by || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </form>
    </section>
  )
}

export default ChiqimCreatePage
