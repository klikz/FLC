import { useEffect, useState } from 'react'
import { fetchZayavkaStatuses } from '../services/api'

function ZayavkaStatusesPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const data = await fetchZayavkaStatuses()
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
        <h1>Zayavka statuslari</h1>
        <p>Tizimdagi zayavka statuslari ro&apos;yxati</p>
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && items.length === 0 && (
        <p className="content-message">Statuslar topilmadi</p>
      )}
      {!loading && items.length > 0 && (
        <div className="table-wrap table-wrap--fill">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Nomi</th>
                <th>Rang</th>
                <th>Load rule</th>
                <th>Tartib</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.code}>
                  <td className="data-table__id">{item.code}</td>
                  <td>{item.name}</td>
                  <td>
                    <span
                      className="status-badge"
                      style={{ backgroundColor: item.color, color: '#111' }}
                    >
                      {item.color}
                    </span>
                  </td>
                  <td>{item.load_rule || '-'}</td>
                  <td>{item.sort_order}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default ZayavkaStatusesPage
