import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { fetchWarehouseCargo, fetchWarehouseRecentKirim, fetchWarehouses } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import { Card, Dropdown, EmptyState, Page, PageHeader, Plate, Skeleton } from '../ui'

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

  useEffect(() => {
    let active = true
    async function loadWarehouses() {
      setLoadingWarehouses(true)
      try {
        const data = await fetchWarehouses('tashqi')
        if (!active) return
        setWarehouses(data)
        setWarehouseId((current) => {
          if (current && data.some((item) => String(item.id) === String(current))) return String(current)
          return data.length > 0 ? String(data[0].id) : ''
        })
      } catch {
        if (active) {
          setWarehouses([])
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
        if (active) setLoadingCargo(false)
      }
    }
    loadCargo()
    return () => {
      active = false
    }
  }, [warehouseId])

  const openZayavka = (zayavkaId) => navigate(`/ombor/kirim-yaratish/${warehouseId}/zayavka/${zayavkaId}`)

  return (
    <Page>
      <PageHeader
        title="Tashqi ombor — Kirim"
        subtitle={warehouse ? `Balansda ${warehouse.balance_item_count || 0} ta yuk` : 'Omborga kelayotgan yuklarni qabul qilish'}
        actions={
          <div className="ui-page__picker">
            <Dropdown
              ariaLabel="Ombor"
              items={warehouses}
              value={warehouseId}
              onChange={setWarehouseId}
              placeholder={loadingWarehouses ? 'Yuklanmoqda...' : 'Omborni tanlang'}
              emptyLabel="Ombor topilmadi"
            />
          </div>
        }
      />

      <Card title="Kirim kutilayotgan yuklar" icon="📥" count={cargoItems.length}>
        {!warehouseId && !loadingWarehouses && <EmptyState>Avval omborni tanlang</EmptyState>}
        {warehouseId && loadingCargo && <Skeleton rows={3} />}
        {warehouseId && !loadingCargo && cargoItems.length === 0 && <EmptyState>Bu omborga kelayotgan yuk yo&apos;q</EmptyState>}
        {warehouseId && !loadingCargo && cargoItems.length > 0 && (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table ui-table--clickable">
              <thead>
                <tr>
                  <th>Zayavka</th>
                  <th>Yuk</th>
                  <th className="ui-num">Soni</th>
                  <th>Izoh</th>
                  <th>Mashina</th>
                  <th>Ortilgan</th>
                  <th>Tracking</th>
                </tr>
              </thead>
              <tbody>
                {cargoItems.map((item) => (
                  <tr
                    key={`${item.tracking_id}-${item.id}`}
                    onClick={() => openZayavka(item.zayavka_id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        openZayavka(item.zayavka_id)
                      }
                    }}
                    tabIndex={0}
                    role="link"
                  >
                    <td>
                      #{item.zayavka_id} {item.zayavka_name || ''}
                    </td>
                    <td>
                      <div className="ui-cell">
                        <strong>{item.name}</strong>
                        {item.model && <small>{item.model}</small>}
                      </div>
                    </td>
                    <td className="ui-num">
                      {item.quantity} <span className="ui-muted">{item.measurement_unit || ''}</span>
                    </td>
                    <td>{item.batch || '—'}</td>
                    <td>{item.car_number ? <Plate>{item.car_number}</Plate> : '—'}</td>
                    <td className="ui-muted">{item.loading_date || '—'}</td>
                    <td className="ui-muted">#{item.tracking_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Oxirgi 10 ta kirim" icon="🕘" count={recentKirimItems.length}>
        {warehouseId && !loadingCargo && recentKirimItems.length === 0 && <EmptyState>Kirimlar hali yo&apos;q</EmptyState>}
        {recentKirimItems.length > 0 && (
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Qabul qilingan</th>
                  <th>Zayavka</th>
                  <th>Yuk</th>
                  <th className="ui-num">Soni</th>
                  <th>Mashina</th>
                  <th>Agent</th>
                  <th>Qabul qilgan</th>
                </tr>
              </thead>
              <tbody>
                {recentKirimItems.map((item) => (
                  <tr key={item.id}>
                    <td className="ui-muted">{formatDateTime(item.accepted_at)}</td>
                    <td>
                      #{item.zayavka_id} {item.zayavka_name || ''}
                    </td>
                    <td>
                      <div className="ui-cell">
                        <strong>{item.name}</strong>
                        {(item.model || item.batch) && <small>{[item.model, item.batch].filter(Boolean).join(' · ')}</small>}
                      </div>
                    </td>
                    <td className="ui-num">
                      {item.quantity} <span className="ui-muted">{item.measurement_unit || ''}</span>
                    </td>
                    <td>
                      <div className="ui-cell">
                        {item.car_number ? <Plate>{item.car_number}</Plate> : '—'}
                        <small>#{item.tracking_id} · {item.loading_date || '—'}</small>
                      </div>
                    </td>
                    <td>{item.agent_name || '—'}</td>
                    <td>{item.accepted_by || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}

export default KirimCreatePage
