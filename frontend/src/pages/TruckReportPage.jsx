import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchTruckReport, fetchTrucks, rateTruckTrip, updateTruckTripArrival } from '../services/api'
import StarRating from '../components/StarRating'
import { formatMoneyWithCny } from '../utils/agentReport'
import { formatDate } from '../utils/formatters'
import { MONEY_MASK } from '../utils/money'
import { Badge, Card, Dropdown, EmptyState, Field, Fields, Page, PageHeader, Plate, Segmented, Skeleton, Stat, Stats } from '../ui'

const RATED_OPTIONS = [
  { value: '', label: 'Barchasi' },
  { value: 'yes', label: 'Baholangan' },
  { value: 'no', label: 'Baholanmagan' },
]

const FILTER_KEYS = ['date_from', 'date_to', 'truck_id', 'driver_name', 'rated']

function tripKey(trip) {
  return `${trip.kind}:${trip.id}`
}

function tripHref(trip) {
  return trip.kind === 'tracking' ? `/tracking/${trip.id}` : `/ombor/ichki/transfer/${trip.id}`
}

/** RFC3339 → YYYY-MM-DD (mahalliy vaqt bo'yicha) — date input uchun. */
function toDateInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function CommentCell({ trip, onSave }) {
  const [draft, setDraft] = useState(trip.rating_comment || '')

  useEffect(() => {
    setDraft(trip.rating_comment || '')
  }, [trip.rating_comment])

  const commit = () => {
    const next = draft.trim()
    if (next !== (trip.rating_comment || '').trim()) onSave(next)
  }

  return (
    <textarea
      className="ui-input ui-input--sm ui-trip-comment"
      rows={1}
      value={draft}
      placeholder="Izoh qo'shish"
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault()
          event.currentTarget.blur()
        }
      }}
    />
  )
}

function TruckReportPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(
    () => Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) || ''])),
    [searchParams],
  )
  const [driverDraft, setDriverDraft] = useState(filters.driver_name)
  const [trucks, setTrucks] = useState([])
  const [trips, setTrips] = useState([])
  const [canViewMoney, setCanViewMoney] = useState({ tracking: false, transfer: false })
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState('')

  const setFilter = (key, value) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  useEffect(() => {
    fetchTrucks()
      .then((items) => setTrucks(items || []))
      .catch(() => setTrucks([]))
  }, [])

  // Haydovchi bo'yicha qidiruv — yozib bo'lgach 400ms dan keyin.
  useEffect(() => {
    if (driverDraft === filters.driver_name) return undefined
    const timer = setTimeout(() => setFilter('driver_name', driverDraft.trim()), 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverDraft])

  useEffect(() => {
    let active = true
    setLoading(true)
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
    fetchTruckReport(params)
      .then((data) => {
        if (!active) return
        setTrips(data.trips || [])
        setCanViewMoney(data.can_view_money || { tracking: false, transfer: false })
      })
      .catch(() => active && setTrips([]))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [filters])

  const summary = useMemo(() => {
    const rated = trips.filter((trip) => trip.rating > 0)
    const sum = rated.reduce((total, trip) => total + trip.rating, 0)
    return {
      total: trips.length,
      rated: rated.length,
      unrated: trips.length - rated.length,
      avg: rated.length ? sum / rated.length : 0,
    }
  }, [trips])

  const truckItems = useMemo(
    () => [
      { id: '', name: 'Barcha furalar' },
      ...trucks.map((truck) => ({ id: String(truck.id), name: truck.plate_number, meta: truck.driver_name })),
    ],
    [trucks],
  )

  const patchTrip = (trip, patch) =>
    setTrips((current) => current.map((row) => (tripKey(row) === tripKey(trip) ? { ...row, ...patch } : row)))

  const saveRating = async (trip, rating) => {
    const previous = trip.rating || 0
    patchTrip(trip, { rating })
    setSavingKey(tripKey(trip))
    try {
      await rateTruckTrip(trip.kind, trip.id, { rating })
    } catch {
      patchTrip(trip, { rating: previous })
    } finally {
      setSavingKey('')
    }
  }

  const saveComment = async (trip, comment) => {
    const previous = trip.rating_comment || ''
    patchTrip(trip, { rating_comment: comment })
    try {
      await rateTruckTrip(trip.kind, trip.id, { comment })
    } catch {
      patchTrip(trip, { rating_comment: previous })
    }
  }

  const saveArrival = async (trip, date) => {
    const previous = { arrived_at: trip.arrived_at, rating: trip.rating }
    patchTrip(trip, date ? { arrived_at: `${date}T00:00:00` } : { arrived_at: '', rating: 0 })
    try {
      await updateTruckTripArrival(trip.kind, trip.id, date)
    } catch {
      patchTrip(trip, previous)
    }
  }

  const hasFilters = FILTER_KEYS.some((key) => filters[key])

  return (
    <Page>
      <PageHeader title="Hisobot — Furalar" subtitle="Furalar tashigan yuklar va har bir tashish uchun haydovchi bahosi" />

      <Card>
        <Fields>
          <Field label="Sanadan (ortilish)">
            <input
              type="date"
              className="ui-input"
              value={filters.date_from}
              max={filters.date_to || undefined}
              onChange={(event) => setFilter('date_from', event.target.value)}
            />
          </Field>
          <Field label="Sanagacha">
            <input
              type="date"
              className="ui-input"
              value={filters.date_to}
              min={filters.date_from || undefined}
              onChange={(event) => setFilter('date_to', event.target.value)}
            />
          </Field>
          <Field label="Fura">
            <Dropdown
              ariaLabel="Fura"
              items={truckItems}
              value={filters.truck_id}
              onChange={(value) => setFilter('truck_id', value)}
              placeholder="Barcha furalar"
              searchThreshold={1}
            />
          </Field>
          <Field label="Haydovchi">
            <input
              className="ui-input"
              value={driverDraft}
              onChange={(event) => setDriverDraft(event.target.value)}
              placeholder="Ism bo'yicha qidirish"
            />
          </Field>
          <Field label="Baho">
            <Segmented label="Baho" value={filters.rated} onChange={(value) => setFilter('rated', value)} options={RATED_OPTIONS} />
          </Field>
        </Fields>
      </Card>

      <Stats>
        <Stat label="Tashishlar" value={summary.total} />
        <Stat label="O'rtacha ball" value={summary.rated ? summary.avg.toFixed(2) : '—'} unit={summary.rated ? '/ 5' : ''} tone="warn" />
        <Stat label="Baholangan" value={summary.rated} tone="success" />
        <Stat label="Baholanmagan" value={summary.unrated} />
      </Stats>

      <Card title="Tashishlar" icon="🚚" count={trips.length}>
        {loading ? (
          <Skeleton rows={5} />
        ) : trips.length === 0 ? (
          <EmptyState>{hasFilters ? "Tanlangan filter bo'yicha tashish topilmadi" : "Hozircha tashishlar yo'q"}</EmptyState>
        ) : (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Fura nomeri</th>
                  <th>Tashish</th>
                  <th>Ortilish sanasi</th>
                  <th>Rejadagi yetib borish</th>
                  <th>Yetib borish sanasi</th>
                  <th>Haydovchi ism sharifi</th>
                  <th className="ui-num">Kelishuv qiymati</th>
                  <th>Baho</th>
                  <th>Qo&apos;shimcha izoh</th>
                </tr>
              </thead>
              <tbody>
                {trips.map((trip) => {
                  const arrived = Boolean(trip.arrived_at)
                  const showMoney = canViewMoney[trip.kind]
                  return (
                    <tr key={tripKey(trip)}>
                      <td>
                        <Plate>{trip.plate_number || '—'}</Plate>
                      </td>
                      <td>
                        <Link to={tripHref(trip)} className="ui-link">
                          <Badge tone={trip.kind === 'tracking' ? 'info' : 'warn'}>
                            {trip.kind === 'tracking' ? 'Tracking' : 'Transfer'} #{trip.id}
                          </Badge>
                        </Link>
                        <div className="ui-muted">
                          {[trip.from_name, trip.to_name].filter(Boolean).join(' → ')}
                        </div>
                      </td>
                      <td>{formatDate(trip.loading_date)}</td>
                      <td>{formatDate(trip.expected_arrival_date)}</td>
                      <td>
                        <input
                          type="date"
                          className="ui-input ui-input--sm"
                          value={toDateInput(trip.arrived_at)}
                          min={trip.loading_date}
                          onChange={(event) => void saveArrival(trip, event.target.value)}
                          aria-label="Yetib borish sanasi"
                        />
                      </td>
                      <td>
                        <strong>{trip.driver_name || '—'}</strong>
                        {trip.driver_phone && <div className="ui-muted">{trip.driver_phone}</div>}
                      </td>
                      <td className="ui-num">
                        {showMoney ? formatMoneyWithCny(trip.amount_usd, trip.amount_cny) : MONEY_MASK}
                      </td>
                      <td>
                        <StarRating
                          value={trip.rating}
                          disabled={!arrived || savingKey === tripKey(trip)}
                          title={arrived ? undefined : "Baho yetib borgandan keyin qo'yiladi"}
                          onChange={(rating) => void saveRating(trip, rating)}
                        />
                        {trip.rated_by_username && <div className="ui-muted">{trip.rated_by_username}</div>}
                      </td>
                      <td>
                        <CommentCell trip={trip} onSave={(comment) => void saveComment(trip, comment)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}

export default TruckReportPage
