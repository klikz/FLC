import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchTrackings } from '../services/api'
import { ARRIVAL_TONE, getArrivalStatus } from '../utils/trackingArrival'
import {
  Badge,
  ButtonLink,
  Card,
  Count,
  EmptyState,
  Page,
  PageHeader,
  Plate,
  Progress,
  SearchInput,
  Segmented,
  Skeleton,
  Stat,
  Stats,
} from '../ui'

const FILTERS = [
  { value: 'all', label: 'Hammasi' },
  { value: 'late', label: 'Kechikkan' },
  { value: 'today', label: 'Bugun' },
  { value: 'soon', label: '1–2 kun' },
  { value: 'transit', label: "Yo'lda" },
]

function zayavkaLabel(item) {
  return item.zayavka_id > 0 ? `#${item.zayavka_id} ${item.zayavka_name || ''}`.trim() : 'Bir nechta zayavka'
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
    fetchTrackings()
      .then((data) => active && setItems(data))
      .catch(() => active && setItems([]))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const rows = useMemo(
    () => items.map((item) => ({ ...item, arrival: getArrivalStatus(item.loading_date, item.expected_arrival_date) })),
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
          [`#${row.id}`, row.car_number, row.gps_device, zayavkaLabel(row), row.agent_name, row.warehouse_name, row.region_name]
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

  const open = (id) => navigate(`/tracking/${id}`)

  return (
    <Page>
      <PageHeader
        title="Tracking ro'yxati"
        badges={<Count>{rows.length}</Count>}
        subtitle="Yo'ldagi va omborda hali to'liq qabul qilinmagan mashinalar"
        actions={
          <ButtonLink to="/tracking/yaratish" variant="primary">
            ＋ Yangi tracking
          </ButtonLink>
        }
      />

      {!loading && rows.length > 0 && (
        <Stats>
          <Stat label="Jami yo'lda" value={counts.all || 0} />
          <Stat label="Kechikkan" value={counts.late || 0} tone={counts.late ? 'danger' : undefined} />
          <Stat label="Bugun keladi" value={counts.today || 0} tone="success" />
          <Stat label="1–2 kunda" value={counts.soon || 0} tone="warn" />
        </Stats>
      )}

      <Card
        flush
        title={
          <Segmented
            label="Holat bo'yicha filtr"
            value={filter}
            onChange={setFilter}
            options={FILTERS.map((item) => ({ ...item, count: counts[item.value] || 0 }))}
          />
        }
        actions={
          <>
            {warehouses.length > 1 && (
              <select
                className="ui-select"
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
            <SearchInput
              placeholder="Mashina, zayavka, agent..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              data-no-expand
            />
          </>
        }
      >
        <div className="ui-card__pad">
          {loading && <Skeleton rows={4} />}
          {!loading && rows.length === 0 && <EmptyState>Yo&apos;lda tracking yo&apos;q — barcha yuklar qabul qilingan</EmptyState>}
          {!loading && rows.length > 0 && filtered.length === 0 && <EmptyState>Filtr bo&apos;yicha tracking topilmadi</EmptyState>}
          {!loading && filtered.length > 0 && (
            <div className="ui-table-wrap">
              <table className="ui-table ui-table--clickable">
                <thead>
                  <tr>
                    <th>Mashina</th>
                    <th>Zayavka</th>
                    <th>Yo&apos;nalish</th>
                    <th>Agent</th>
                    <th>GPS</th>
                    <th>Yo&apos;l</th>
                    <th>Holat</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr
                      key={item.id}
                      className={item.arrival.tone === 'late' ? 'is-late' : undefined}
                      onClick={() => open(item.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          open(item.id)
                        }
                      }}
                      tabIndex={0}
                      role="link"
                    >
                      <td>
                        <div className="ui-cell">
                          <Plate>{item.car_number || '—'}</Plate>
                          <small>#{item.id}</small>
                        </div>
                      </td>
                      <td className={item.zayavka_id > 0 ? undefined : 'ui-muted'}>{zayavkaLabel(item)}</td>
                      <td>
                        {item.region_name || '—'} <span className="ui-arrow">→</span> {item.warehouse_name || '—'}
                      </td>
                      <td>{item.agent_name || <span className="ui-muted">—</span>}</td>
                      <td>
                        {item.gps_device ? (
                          <Link
                            to={`/gps/test?tracking=${item.id}`}
                            onClick={(event) => event.stopPropagation()}
                            onKeyDown={(event) => event.stopPropagation()}
                            title="Xaritada ko'rish"
                          >
                            📍 {item.gps_device}
                          </Link>
                        ) : (
                          <span className="ui-muted">—</span>
                        )}
                      </td>
                      <td className="ui-col-trip">
                        <div className="ui-stack ui-stack--tight">
                          <div className="ui-row ui-row--between ui-muted ui-text-sm">
                            <span>{item.loading_date || '—'}</span>
                            <span>{item.expected_arrival_date || '—'}</span>
                          </div>
                          <Progress value={item.arrival.progress ?? 0} tone={ARRIVAL_TONE[item.arrival.tone]} />
                        </div>
                      </td>
                      <td>
                        <Badge tone={ARRIVAL_TONE[item.arrival.tone]}>{item.arrival.label}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
    </Page>
  )
}

export default TrackingListPage
