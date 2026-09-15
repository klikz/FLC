import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  dispatchWarehouseChiqim,
  fetchReceivers,
  fetchWarehouseBalance,
  fetchWarehouseRecentChiqim,
  fetchWarehouses,
} from '../services/api'

function ChiqimCreatePage({ warehouseType = 'tashqi' }) {
  const [searchParams] = useSearchParams()
  const [warehouses, setWarehouses] = useState([])
  const [receivers, setReceivers] = useState([])
  const [warehouseId, setWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [warehouse, setWarehouse] = useState(null)
  const [balanceItems, setBalanceItems] = useState([])
  const [recentChiqimItems, setRecentChiqimItems] = useState([])
  const [loadingWarehouses, setLoadingWarehouses] = useState(true)
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [loadingRecentChiqim, setLoadingRecentChiqim] = useState(false)
  const [dispatchingId, setDispatchingId] = useState(null)
  const [dispatchDialog, setDispatchDialog] = useState(null)

  const title = warehouseType === 'ichki' ? 'Ichki ombor — Chiqim' : 'Tashqi ombor — Chiqim'

  const loadBalanceData = useCallback(async (activeRef) => {
    if (!warehouseId) {
      setWarehouse(null)
      setBalanceItems([])
      setRecentChiqimItems([])
      return
    }
    setLoadingBalance(true)
    setLoadingRecentChiqim(true)
    try {
      const [balanceData, chiqimData] = await Promise.all([
        fetchWarehouseBalance(warehouseId),
        fetchWarehouseRecentChiqim(warehouseId),
      ])
      if (activeRef.current) {
        setWarehouse(balanceData.warehouse || chiqimData.warehouse || null)
        const items = (balanceData.balance || []).filter(
          (item) =>
            item.status === 'omborda' && (item.available_quantity ?? item.quantity) > 0,
        )
        setBalanceItems(items)
        setRecentChiqimItems(chiqimData.chiqim || [])
      }
    } catch {
      if (activeRef.current) {
        setWarehouse(null)
        setBalanceItems([])
        setRecentChiqimItems([])
      }
    } finally {
      if (activeRef.current) {
        setLoadingBalance(false)
        setLoadingRecentChiqim(false)
      }
    }
  }, [warehouseId])

  useEffect(() => {
    let active = true
    async function loadWarehouses() {
      try {
        const [warehouseList, receiverList] = await Promise.all([
          fetchWarehouses(warehouseType),
          fetchReceivers(),
        ])
        if (active) {
          setWarehouses(warehouseList)
          setReceivers(receiverList)
        }
      } catch {
        if (active) {
          setWarehouses([])
          setReceivers([])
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
    const activeRef = { current: true }
    loadBalanceData(activeRef)
    return () => {
      activeRef.current = false
    }
  }, [loadBalanceData])

  const openDispatchDialog = (item) => {
    const available = item.available_quantity ?? item.quantity
    setDispatchDialog({
      item: { ...item, quantity: available },
      dispatched_quantity: available,
      recipient_name: '',
      comment: '',
    })
  }

  const updateDispatchField = (field, value) => {
    setDispatchDialog((current) => {
      if (!current) {
        return current
      }
      return { ...current, [field]: value }
    })
  }

  const handleDispatch = async () => {
    if (!dispatchDialog) {
      return
    }
    const { item, dispatched_quantity, recipient_name, comment } = dispatchDialog
    const qty = Number(dispatched_quantity)
    if (!qty || qty <= 0 || qty > item.quantity) {
      return
    }

    setDispatchingId(item.id)
    try {
      await dispatchWarehouseChiqim(warehouseId, {
        balance_item_id: item.id,
        dispatched_quantity: qty,
        recipient_name: recipient_name || '',
        comment,
      })
      setDispatchDialog(null)
      await loadBalanceData({ current: true })
    } catch {
      // toast interceptor shows backend error
    } finally {
      setDispatchingId(null)
    }
  }

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header">
        <h1>{title}</h1>
        <p>Ombordan yuk chiqarish (GDN — Goods Dispatch Note)</p>
        {warehouse && (
          <p>Balans: {warehouse.balance_item_count || 0} ta yuk pozitsiyasi</p>
        )}
      </div>

      <div className="zayavka-form">
        <div className="zayavka-form__section">
          <h2>Ombor tanlash</h2>
          <div className="zayavka-form__main-grid">
            <label>
              Ombor
              <select
                name="warehouse_id"
                value={warehouseId}
                onChange={(event) => setWarehouseId(event.target.value)}
                disabled={loadingWarehouses}
                required
              >
                <option value="" disabled>
                  Tanlang
                </option>
                {warehouses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="zayavka-form__section">
          <h2>Chiqariladigan yuklar</h2>
          {!warehouseId && (
            <p className="content-message">Avval omborni tanlang</p>
          )}
          {warehouseId && loadingBalance && (
            <p className="content-message">Yuklar yuklanmoqda...</p>
          )}
          {warehouseId && !loadingBalance && balanceItems.length === 0 && (
            <p className="content-message">Chiqarish uchun mavjud yuklar topilmadi</p>
          )}
          {warehouseId && !loadingBalance && balanceItems.length > 0 && (
            <div className="table-wrap table-wrap--fill">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Zayavka</th>
                    <th>Nomi</th>
                    <th>Model</th>
                    <th>Mavjud</th>
                    <th>Birlik</th>
                    <th>Batch</th>
                    <th>Tracking</th>
                    <th>Qabul qilingan</th>
                  </tr>
                </thead>
                <tbody>
                  {balanceItems.map((item) => (
                    <tr
                      key={item.id}
                      className="data-table__row--clickable"
                      onClick={() => openDispatchDialog(item)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          openDispatchDialog(item)
                        }
                      }}
                      tabIndex={0}
                      role="button"
                    >
                      <td>
                        #{item.zayavka_id} {item.zayavka_name || ''}
                      </td>
                      <td>{item.name}</td>
                      <td>{item.model || '-'}</td>
                      <td>{item.quantity}</td>
                      <td>{item.measurement_unit || '-'}</td>
                      <td>{item.batch || '-'}</td>
                      <td>#{item.tracking_id}</td>
                      <td className="data-table__date">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString('uz-UZ')
                          : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="zayavka-form__section">
          <h2>Oxirgi 10 ta chiqim</h2>
          {!warehouseId && (
            <p className="content-message">Avval omborni tanlang</p>
          )}
          {warehouseId && loadingRecentChiqim && (
            <p className="content-message">Chiqimlar yuklanmoqda...</p>
          )}
          {warehouseId && !loadingRecentChiqim && recentChiqimItems.length === 0 && (
            <p className="content-message">Chiqimlar topilmadi</p>
          )}
          {warehouseId && !loadingRecentChiqim && recentChiqimItems.length > 0 && (
            <div className="table-wrap table-wrap--fill">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Zayavka</th>
                    <th>Nomi</th>
                    <th>Model</th>
                    <th>Chiqarilgan</th>
                    <th>Qolgan</th>
                    <th>Birlik</th>
                    <th>Qabul qiluvchi</th>
                    <th>Chiqargan</th>
                    <th>Sana</th>
                  </tr>
                </thead>
                <tbody>
                  {recentChiqimItems.map((item) => (
                    <tr key={item.id}>
                      <td>
                        #{item.zayavka_id} {item.zayavka_name || ''}
                      </td>
                      <td>{item.name}</td>
                      <td>{item.model || '-'}</td>
                      <td>{item.dispatched_quantity}</td>
                      <td>{item.balance_after}</td>
                      <td>{item.measurement_unit || '-'}</td>
                      <td>{item.recipient_name || '-'}</td>
                      <td>{item.dispatched_by || '-'}</td>
                      <td className="data-table__date">
                        {item.dispatched_at
                          ? new Date(item.dispatched_at).toLocaleString('uz-UZ')
                          : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {dispatchDialog && (
        <div className="dialog-overlay" onClick={() => setDispatchDialog(null)}>
          <div
            className="dialog dialog--wide"
            onClick={(event) => event.stopPropagation()}
          >
            <h2>Yuk chiqarish</h2>
            <p>
              <strong>{dispatchDialog.item.name}</strong>
              {dispatchDialog.item.model ? ` — ${dispatchDialog.item.model}` : ''}
            </p>
            <p>
              Mavjud: {dispatchDialog.item.quantity}{' '}
              {dispatchDialog.item.measurement_unit || ''}
            </p>

            <div className="zayavka-form__main-grid">
              <label>
                Chiqariladigan miqdor
                <input
                  type="number"
                  min="0.01"
                  max={dispatchDialog.item.quantity}
                  step="any"
                  value={dispatchDialog.dispatched_quantity}
                  onChange={(event) =>
                    updateDispatchField('dispatched_quantity', event.target.value)
                  }
                />
              </label>
              <label>
                Qabul qiluvchi
                <select
                  value={dispatchDialog.recipient_name}
                  onChange={(event) =>
                    updateDispatchField('recipient_name', event.target.value)
                  }
                >
                  <option value="">Tanlang yoki bo&apos;sh qoldiring</option>
                  {receivers.map((receiver) => (
                    <option key={receiver.id} value={receiver.name}>
                      {receiver.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="zayavka-form__full-width">
                Izoh
                <textarea
                  rows={2}
                  value={dispatchDialog.comment}
                  onChange={(event) => updateDispatchField('comment', event.target.value)}
                />
              </label>
            </div>

            <div className="dialog__actions">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setDispatchDialog(null)}
                disabled={dispatchingId !== null}
              >
                Bekor qilish
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleDispatch}
                disabled={dispatchingId !== null}
              >
                {dispatchingId !== null ? 'Chiqarilmoqda...' : 'Chiqarish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default ChiqimCreatePage
