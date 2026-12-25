import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchTrackings } from '../services/api'
import { getArrivalStatus } from '../utils/trackingArrival'

const FILTERS = [
  { key: 'all', label: 'Hammasi' },
  { key: 'late', label: 'Kechikkan' },
  { key: 'today', label: 'Bugun' },
  { key: 'soon', label: '1–2 kun' },
  { key: 'transit', label: "Yo'lda" },
]

function zayavkaLabel(item) {
  return item.zayavka_id > 0
    ? `#${item.zayavka_id} ${item.zayavka_name || ''}`.trim()
    : 'Bir nechta zayavka'
}

function TrackingListPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [warehouse, setWarehouse] = useState('')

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

  const rows = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        arrival: getArrivalStatus(item.loading_date, item.expected_arrival_date),
      })),
    [items],
  )

  const counts = useMemo(() => {
    const result = { all: rows.length }
    rows.forEach((row) => {
      result[row.arrival.tone] = (result[row.arrival.tone] || 0) + 1
    })
    return result
  }, [rows])

  const warehouses = useMemo(
    () => [...new Set(rows.map((row) => row.warehouse_name).filter(Boolean))].sort(),
    [rows],
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return rows
      .filter((row) => filter === 'all' || row.arrival.tone === filter)
      .filter((row) => !warehouse || row.warehouse_name === warehouse)
      .filter(
        (row) =>
          !query ||
          [
            `#${row.id}`,
            row.car_number,
            zayavkaLabel(row),
            row.agent_name,
            row.warehouse_name,
            row.region_name,
          ]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(query)),
      )
      .sort((a, b) => {
        // Kechikkanlar va eng yaqin keladiganlar tepada
        const aLeft = a.arrival.daysLeft ?? Number.POSITIVE_INFINITY
        const bLeft = b.arrival.daysLeft ?? Number.POSITIVE_INFINITY
        return aLeft - bLeft || b.id - a.id
      })
  }, [rows, filter, warehouse, search])

  const openTracking = (id) => navigate(`/tracking/${id}`)

  return (
    <section className="content-card content-card--fill zv-page tr-page">
      <div className="zv-hero">
        <div>
          <h1>
            Tracking ro&apos;yxati <span className="zv-count">{rows.length}</span>
          </h1>
          <p>Yo&apos;ldagi va omborda hali to&apos;liq qabul qilinmagan mashinalar</p>
        </div>
        <Link to="/tracking/yaratish" className="primary-button tr-hero-action">
          ＋ Yangi tracking
        </Link>
      </div>

      {!loading && rows.length > 0 && (
        <div className="tr-stats">
          <div className="zv-kpi">
            <span>Jami yo&apos;lda</span>
            <strong>{counts.all || 0}</strong>
          </div>
          <div className={`zv-kpi tr-kpi--late${counts.late ? ' is-alert' : ''}`}>
            <span>Kechikkan</span>
            <strong>{counts.late || 0}</strong>
          </div>
          <div className="zv-kpi tr-kpi--today">
            <span>Bugun keladi</span>
            <strong>{counts.today || 0}</strong>
          </div>
          <div className="zv-kpi tr-kpi--soon">
            <span>1–2 kunda</span>
            <strong>{counts.soon || 0}</strong>
          </div>
        </div>
      )}

      <div className="zv-card">
        <div className="tr-toolbar">
          <div className="tr-filters" role="tablist" aria-label="Holat bo'yicha filtr">
            {FILTERS.map((item) => {
              const active = filter === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`tr-filter tr-filter--${item.key}${active ? ' is-active' : ''}`}
                  onClick={() => setFilter(item.key)}
                >
                  {item.label}
                  <span className="tr-filter__count">{counts[item.key] || 0}</span>
                </button>
              )
            })}
          </div>
          <div className="tr-toolbar__right">
            {warehouses.length > 1 && (
              <select
                className="tr-select"
                value={warehouse}
                onChange={(event) => setWarehouse(event.target.value)}
                aria-label="Ombor bo'yicha filtr"
              >
                <option value="">Barcha omborlar</option>
                {warehouses.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="search"
              className="zv-search"
              placeholder="Qidirish: mashina, zayavka, agent..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading && (
          <div className="zv-skeleton">
            <div className="zv-skeleton__bar" />
            <div className="zv-skeleton__bar" />
            <div className="zv-skeleton__bar" />
          </div>
        )}
        {!loading && rows.length === 0 && (
          <div className="zv-empty">Yo&apos;lda tracking yo&apos;q — barcha yuklar qabul qilingan</div>
        )}
        {!loading && rows.length > 0 && filtered.length === 0 && (
          <div className="zv-empty">Filtr bo&apos;yicha tracking topilmadi</div>
        )}
        {!loading && filtered.length > 0 && (
          <div className="table-wrap">
            <table className="data-table tr-table">
              <thead>
                <tr>
                  <th>Mashina</th>
                  <th>Zayavka</th>
                  <th>Yo&apos;nalish</th>
                  <th>Agent</th>
                  <th>Yo&apos;l</th>
                  <th>Holat</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    className={`tr-row tr-row--${item.arrival.tone}`}
                    onClick={() => openTracking(item.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        openTracking(item.id)
                      }
                    }}
                    tabIndex={0}
                    role="link"
                  >
                    <td>
                      <div className="zv-cell-stack">
                        <span className="chiqim-plate">{item.car_number || '—'}</span>
                        <small>Tracking #{item.id}</small>
                      </div>
                    </td>
                    <td>
                      <span className={item.zayavka_id > 0 ? undefined : 'zv-muted'}>
                        {zayavkaLabel(item)}
                      </span>
                    </td>
                    <td>
                      <div className="tr-route">
                        <span>{item.region_name || '—'}</span>
                        <span className="zv-arrow" aria-hidden="true">
                          →
                        </span>
                        <span>{item.warehouse_name || '—'}</span>
                      </div>
                    </td>
                    <td>{item.agent_name || <span className="zv-muted">—</span>}</td>
                    <td>
                      <div className="tr-trip">
                        <div className="tr-trip__dates">
                          <span>{item.loading_date || '—'}</span>
                          <span>{item.expected_arrival_date || '—'}</span>
                        </div>
                        <div className="tr-trip__bar">
                          <span style={{ width: `${item.arrival.progress ?? 0}%` }} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`tr-badge tr-badge--${item.arrival.tone}`}>
                        {item.arrival.label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}

export default TrackingListPage
