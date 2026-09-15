import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchActiveZayavkas } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import { formatStatusProgress } from '../utils/zayavkaStatus'

function ZayavkaListPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function init() {
      try {
        const data = await fetchActiveZayavkas()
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
        <h1>Zayavkalar ro&apos;yxati</h1>
        <p>Faqat active bo&apos;lgan zayavkalar</p>
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}

      {!loading && items.length === 0 && (
        <p className="content-message">Active zayavkalar topilmadi</p>
      )}

      {!loading && items.length > 0 && (
        <div className="table-wrap table-wrap--fill">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Umumiy nomi</th>
                <th>Yetkazib beruvchi</th>
                <th>Qabul qiluvchi</th>
                <th>Hajm (m³)</th>
                <th>Status</th>
                <th>Yaratilgan</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const progress = formatStatusProgress(item)
                return (
                  <tr
                    key={item.id}
                    className="data-table__row--clickable"
                    onClick={() => navigate(`/zayavka/${item.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        navigate(`/zayavka/${item.id}`)
                      }
                    }}
                    tabIndex={0}
                    role="link"
                  >
                    <td className="data-table__id">{item.id}</td>
                    <td>{item.general_name || '-'}</td>
                    <td>{item.supplier_name || '-'}</td>
                    <td>{item.receiver_name || '-'}</td>
                    <td>{item.volume_m3?.toFixed?.(4) ?? item.volume_m3}</td>
                    <td>
                      <span
                        className="status-badge"
                        style={{ backgroundColor: item.status_color || '#9a9a9a' }}
                      >
                        {item.status_name || item.status || '-'}
                        {progress ? ` ${progress}` : ''}
                      </span>
                      {item.has_open_exception && (
                        <span className="zayavka-issue-label">muammo</span>
                      )}
                    </td>
                    <td className="data-table__date">
                      {formatDateTime(item.created_at)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default ZayavkaListPage
