import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchTrackings } from '../services/api'

function TrackingListPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const data = await fetchTrackings()
        if (active) {
          setItems(data)
        }
      } catch {
        if (active) {
          setItems([])
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }
    init()
    return () => {
      active = false
    }
  }, [])

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header">
        <h1>Tracking ro&apos;yxati</h1>
        <p>Omborda hali to&apos;liq qabul qilinmagan trackinglar</p>
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && items.length === 0 && (
        <p className="content-message">Trackinglar topilmadi</p>
      )}
      {!loading && items.length > 0 && (
        <div className="table-wrap table-wrap--fill">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Zayavka</th>
                <th>Ortilish regioni</th>
                <th>Sklad nomi</th>
                <th>Fura nomeri</th>
                <th>Agent nomi</th>
                <th>Ortilish sanasi</th>
                <th>Yetib borish sanasi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="data-table__row--clickable"
                  onClick={() => navigate(`/tracking/${item.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      navigate(`/tracking/${item.id}`)
                    }
                  }}
                  tabIndex={0}
                  role="link"
                >
                  <td>#{item.id}</td>
                  <td>
                    {item.zayavka_id > 0
                      ? `#${item.zayavka_id} ${item.zayavka_name || ''}`.trim()
                      : 'Bir nechta zayavka'}
                  </td>
                  <td>{item.region_name || '-'}</td>
                  <td>{item.warehouse_name || '-'}</td>
                  <td>{item.car_number}</td>
                  <td>{item.agent_name || '-'}</td>
                  <td className="data-table__date">{item.loading_date}</td>
                  <td className="data-table__date">{item.expected_arrival_date || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default TrackingListPage
