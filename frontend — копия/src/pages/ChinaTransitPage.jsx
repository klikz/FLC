import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchInTransitWarehouseTransfers } from '../services/api'

function statusLabel(status) {
  switch (status) {
    case 'in_transit':
      return "Yo'lda"
    case 'partially_received':
      return 'Qisman qabul'
    case 'received':
      return 'Qabul qilingan'
    default:
      return status || '-'
  }
}

function ChinaTransitPage() {
  const [transfers, setTransfers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedTransfer, setSelectedTransfer] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const data = await fetchInTransitWarehouseTransfers()
        if (active) {
          setTransfers(data.transfers || [])
        }
      } catch {
        if (active) setTransfers([])
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header">
        <h1>Xitoy-tranzit</h1>
        <p>Tashqi ombordan ortilgan, ichki omborga yo&apos;ldagi transferlar</p>
      </div>

      <div className="zayavka-form">
        <div className="zayavka-form__section">
          <h2>Transferlar</h2>
          {loading && <p className="content-message">Yuklanmoqda...</p>}
          {!loading && transfers.length === 0 && (
            <p className="content-message">Yo&apos;ldagi transferlar yo&apos;q</p>
          )}
          {!loading && transfers.length > 0 && (
            <div className="table-wrap table-wrap--fill">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Mashina</th>
                    <th>Agent</th>
                    <th>Qayerdan</th>
                    <th>Qayerga</th>
                    <th>Ortilish</th>
                    <th>Yetib borish</th>
                    <th>Status</th>
                    <th>Yuklar</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.map((item) => (
                    <tr
                      key={item.id}
                      className={`data-table__row--clickable ${
                        selectedTransfer?.id === item.id ? 'is-selected' : ''
                      }`}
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
                      <td>{item.car_number}</td>
                      <td>{item.agent_name || item.driver_name || '-'}</td>
                      <td>{item.from_warehouse_name}</td>
                      <td>{item.to_warehouse_name}</td>
                      <td>{item.loading_date}</td>
                      <td>{item.expected_arrival_date || '—'}</td>
                      <td>{statusLabel(item.status)}</td>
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
            <div className="zayavka-form__section-header">
              <h2>
                Transfer #{selectedTransfer.id} — {selectedTransfer.car_number}
              </h2>
              <Link to={`/ombor/xitoy-tranzit/${selectedTransfer.id}`}>Hujjatlar / batafsil</Link>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Zayavka</th>
                    <th>Nomi</th>
                    <th>Model</th>
                    <th>Ortilgan</th>
                    <th>Qabul</th>
                    <th>Rad</th>
                    <th>Qolgan</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedTransfer.lines || []).map((line) => (
                    <tr
                      key={line.id}
                      className={line.is_complete ? 'data-table__row--loaded' : undefined}
                    >
                      <td>
                        #{line.zayavka_id} {line.zayavka_name || ''}
                      </td>
                      <td>{line.name}</td>
                      <td>{line.model || '-'}</td>
                      <td>{line.shipped_quantity}</td>
                      <td>{line.accepted_quantity}</td>
                      <td>{line.rejected_quantity}</td>
                      <td>{line.remaining_quantity}</td>
                      <td>{line.is_complete ? 'Yakunlangan' : "Yo'lda"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default ChinaTransitPage
