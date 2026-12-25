import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { fetchWarehouseCargo, fetchWarehouseRecentKirim, fetchWarehouses } from '../services/api'

function KirimCreatePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [warehouses, setWarehouses] = useState([])
  const [warehouseId, setWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [warehouse, setWarehouse] = useState(null)
  const [cargoItems, setCargoItems] = useState([])
  const [recentKirimItems, setRecentKirimItems] = useState([])
  const [loadingWarehouses, setLoadingWarehouses] = useState(true)
  const [loadingCargo, setLoadingCargo] = useState(false)
  const [loadingRecentKirim, setLoadingRecentKirim] = useState(false)

  useEffect(() => {
    let active = true
    async function loadWarehouses() {
      setLoadingWarehouses(true)
      try {
        const data = await fetchWarehouses('tashqi')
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
    let active = true
    async function loadCargo() {
      if (!warehouseId) {
        setWarehouse(null)
        setCargoItems([])
        setRecentKirimItems([])
        return
      }
      setLoadingCargo(true)
      setLoadingRecentKirim(true)
      try {
        const [cargoData, kirimData] = await Promise.all([
          fetchWarehouseCargo(warehouseId),
          fetchWarehouseRecentKirim(warehouseId),
        ])
        if (active) {
          setWarehouse(cargoData.warehouse || kirimData.warehouse || null)
          setCargoItems(cargoData.cargo_items || [])
          setRecentKirimItems(kirimData.kirim || [])
        }
      } catch {
        if (active) {
          setWarehouse(null)
          setCargoItems([])
          setRecentKirimItems([])
        }
      } finally {
        if (active) {
          setLoadingCargo(false)
          setLoadingRecentKirim(false)
        }
      }
    }
    loadCargo()
    return () => {
      active = false
    }
  }, [warehouseId])

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>Kirim yaratish</h1>
          <p>Omborga kirim qilinadigan yuklar</p>
          {warehouse && (
            <p className="content-card__meta">
              Balans: {warehouse.balance_item_count || 0} ta yuk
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
          <h2>Omborga tegishli yuklar</h2>
          {!warehouseId && !loadingWarehouses && (
            <p className="content-message">Avval omborni tanlang</p>
          )}
          {warehouseId && loadingCargo && (
            <p className="content-message">Yuklar yuklanmoqda...</p>
          )}
          {warehouseId && !loadingCargo && cargoItems.length === 0 && (
            <p className="content-message">Bu omborda yuklar topilmadi</p>
          )}
          {warehouseId && !loadingCargo && cargoItems.length > 0 && (
            <div className="table-wrap table-wrap--fill">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Zayavka</th>
                    <th>Nomi</th>
                    <th>Model</th>
                    <th>Soni</th>
                    <th>Birlik</th>
                    <th>Batch</th>
                    <th>Fura nomeri</th>
                    <th>Ortilish sanasi</th>
                    <th>Tracking</th>
                  </tr>
                </thead>
                <tbody>
                  {cargoItems.map((item) => (
                    <tr
                      key={`${item.tracking_id}-${item.id}`}
                      className="data-table__row--clickable"
                      onClick={() =>
                        navigate(
                          `/ombor/kirim-yaratish/${warehouseId}/zayavka/${item.zayavka_id}`,
                        )
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          navigate(
                            `/ombor/kirim-yaratish/${warehouseId}/zayavka/${item.zayavka_id}`,
                          )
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
                      <td>{item.quantity}</td>
                      <td>{item.measurement_unit || '-'}</td>
                      <td>{item.batch || '-'}</td>
                      <td>{item.car_number || '-'}</td>
                      <td className="data-table__date">{item.loading_date || '-'}</td>
                      <td>#{item.tracking_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="zayavka-form__section">
          <h2>Oxirgi 10 ta kirim</h2>
          {!warehouseId && !loadingWarehouses && (
            <p className="content-message">Avval omborni tanlang</p>
          )}
          {warehouseId && loadingRecentKirim && (
            <p className="content-message">Kirimlar yuklanmoqda...</p>
          )}
          {warehouseId && !loadingRecentKirim && recentKirimItems.length === 0 && (
            <p className="content-message">Kirimlar topilmadi</p>
          )}
          {warehouseId && !loadingRecentKirim && recentKirimItems.length > 0 && (
            <div className="table-wrap table-wrap--fill">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Zayavka</th>
                    <th>Nomi</th>
                    <th>Model</th>
                    <th>Soni</th>
                    <th>Birlik</th>
                    <th>Batch</th>
                    <th>Fura</th>
                    <th>Ortilish</th>
                    <th>Agent</th>
                    <th>Tracking</th>
                    <th>Qabul qilgan</th>
                    <th>Qabul qilingan</th>
                  </tr>
                </thead>
                <tbody>
                  {recentKirimItems.map((item) => (
                    <tr key={item.id}>
                      <td>
                        #{item.zayavka_id} {item.zayavka_name || ''}
                      </td>
                      <td>{item.name}</td>
                      <td>{item.model || '-'}</td>
                      <td>{item.quantity}</td>
                      <td>{item.measurement_unit || '-'}</td>
                      <td>{item.batch || '-'}</td>
                      <td>{item.car_number || '-'}</td>
                      <td className="data-table__date">{item.loading_date || '-'}</td>
                      <td>{item.agent_name || '-'}</td>
                      <td>#{item.tracking_id}</td>
                      <td>{item.accepted_by || '-'}</td>
                      <td className="data-table__date">
                        {item.accepted_at
                          ? new Date(item.accepted_at).toLocaleString('uz-UZ')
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
    </section>
  )
}

export default KirimCreatePage
